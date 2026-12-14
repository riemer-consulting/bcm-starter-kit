# 21 — Datenmigration v2.4.x → v2.5.0

## Erkennung

`detectLegacyPlaintext()` sucht:
- einen Klartext-Arbeitsstand unter `bcm_workbook_v1` (sofern nicht der Platzhalter);
- Klartext-Sicherungen `bcm_autobackup_*`;
- Klartext-Recovery-Daten `bcm_workbook_recovery_*`.

Recovery-Einträge, die nur den Platzhalter enthalten (von einer Altversion
angelegt), werden gelöscht.

| Startzustand | Bildschirm |
|---|---|
| kein Tresor, keine Daten | „Datenschutz einrichten“ |
| kein Tresor, Klartextdaten | „Ihre Daten werden jetzt verschlüsselt“ mit Übersicht (Anzahl Prozessakten, Sicherungen, Recovery-Daten); Angebot einer unverschlüsselten Vorab-Sicherung |
| Tresor mit `migration:"pending"` | „Gesperrt“ mit Hinweis „Umstellung wird nach dem Entsperren fortgesetzt“. **Seit Review RT-P0/CR-P1-1** ist dieses Klartextfeld nur noch ein Hinweis; ob nach dem Entsperren tatsächlich migriert wird, entscheidet der verschlüsselte Eintrag `vaultstate`. |
| Tresor fertig, trotzdem Klartext (Altversion oder fremde Datei) | nach dem Entsperren: verschlüsselte Übernahme als Recovery-Einträge „altversion“ und Hinweisdialog; **nie** als Arbeitsstand oder Sicherung |
| Verschlüsselte Einträge, aber kein Tresor-Datensatz | „Schlüsseldaten fehlen“ (seit Review CR-P2-3) statt Neueinrichtung |

## Ablauf (`App.vaultMigrate` → `absorbLegacyPlaintext(…, 'migrate')`)

1. Tresor anlegen mit `migration:"pending"`; der Datensatz wird zuerst
   geschrieben, danach der verschlüsselte Eintrag `vaultstate` =
   `{migration:"pending"}`.
2. Klartext **erst jetzt** erfassen (nach der langsamen Schlüsselableitung,
   Review CR-P2-2) und jeden Eintrag verschlüsselt schreiben: Arbeitsstand →
   `workbook`, `bcm_autobackup_N` → `autobackup_N`, Recovery →
   `recovery_<ts>`. Rollen werden nur vergeben, wenn noch kein
   verschlüsselter Eintrag dieser Rolle existiert; sonst entsteht ein
   eindeutig benannter `recovery_…_altversion`-Eintrag. Inhaltsgleiche Daten
   werden nicht doppelt abgelegt.
3. Auf die Warteschlange warten; dann **unabhängig verifizieren**: jeden
   Eintrag frisch aus localStorage lesen, entschlüsseln und byte-genau mit dem
   Klartext vergleichen.
4. Erst danach Klartext entfernen — **nur, wenn er sich seit dem Einlesen
   nicht verändert hat** (Vergleichen-und-Löschen). Hat eine ältere Version
   inzwischen neu geschrieben, bleibt der Klartext liegen und wird in einem
   weiteren Durchlauf als „altversion“ übernommen
   (`absorbLegacyUntilStable`, höchstens drei Durchläufe, T-30).
   `bcm_workbook_v1` erhält den Platzhalter.
5. `vaultstate` und Tresor-Datensatz auf `done` setzen.
6. **Schlüsselrotation** (Nachtest-Befund N1): neuer Datenschlüssel und neue
   Tresor-ID. Chiffretexte aus der Umstellungsphase — insbesondere ein
   `vaultstate` mit `pending` — sind danach nicht mehr entschlüsselbar und
   können nicht zurückgespielt werden.
7. Arbeitsstand über den Ladepfad laden (Schema-Migration, **Prüfung wie
   ein Import**, Recovery-Dialog bei beschädigten Daten).

**Fortsetzung nach einem Abbruch** (beim nächsten Entsperren): Klartext wird
**nie automatisch** zum Arbeitsstand. Er wird als `recovery_…_altversion`
abgelegt (inhaltsgleiche, bereits verschlüsselte Einträge werden nur
entfernt). Fehlt der verschlüsselte Arbeitsstand, bietet ein Dialog die
Übernahme an (mit Kundenname und Prozessakten zur Wiedererkennung); die
Übernahme läuft über die Importprüfung. Danach Schlüsselrotation wie in
Schritt 6 (das Passwort liegt beim Entsperren vor).

Schlägt ein Schritt fehl, wird gesperrt und die Meldung lautet
„Die Umstellung wurde **NICHT** abgeschlossen … Ihre bisherigen Daten sind
unverändert vorhanden“. Es gibt keinen Pfad, der einen Fehler als Erfolg meldet.

## Abbruchsicherheit

| Abbruch nach Schritt | Zustand | Verhalten beim nächsten Start |
|---|---|---|
| vor 1 | unverändert | Migrationsbildschirm |
| 1 | Tresor `pending`, Klartext vollständig | Entsperren → Fortsetzung ab Schritt 2 (Klartext ist maßgeblich) |
| 2–3 | teilweise verschlüsselt, Klartext vollständig | wie oben; Einträge werden neu geschrieben |
| 4 (teilweise) | Platzhalter gesetzt, einzelne Klartext-Sicherungen übrig | Entsperren → übrige Einträge übernehmen und löschen |
| 5 | fertig | normal |

Nachweise:
- **T-09** (Chromium und WebKitGTK): simulierter Abbruch nach dem
  Verschlüsseln, Neustart, Fortsetzung, kein Datenverlust, kein Klartext.
- **T-08:** reguläre Migration.
- **T-25:** echte v2.4.2-Datei erzeugt die Altdaten.
- **Startup-Regression:** 6 Speicherzustände, inklusive beschädigter und zu
  neuer Daten hinter der Migration.

## Ältere Versionen parallel

- **Nach der Migration** sieht v2.4.x unter `bcm_workbook_v1` ein
  unbekanntes Schema. Sie öffnet deshalb nicht stillschweigend leer, sondern
  zeigt ihren Wiederherstellungsdialog (T-25).
- **Schreibt die Altversion dennoch Klartext** (z. B. nach „Leeres Workbook
  öffnen“), übernimmt ein entsperrter v2.5.0-Tab die Daten über das
  `storage`-Ereignis sofort verschlüsselt und löscht den Klartext. Ein
  gesperrter Tab holt das beim nächsten Entsperren nach. Der Nutzer erhält
  einen Hinweis (T-25).
- **Grenze:** Die Altversion kann nicht daran gehindert werden, erneut
  Klartext zu schreiben. Zwischen Schreiben und Übernahme liegt dieser kurz im
  Speicher. Empfehlung: Altversionen löschen (Handbuch, Migrationsanleitung).

## Grenzen beim Umgang mit vorhandenen Klartextkopien

- `localStorage.removeItem` entfernt den Eintrag logisch. Browser speichern
  localStorage in eigenen Datenbankdateien (z. B. LevelDB/SQLite). Ältere
  Fragmente können bis zur internen Verdichtung physisch auf dem Datenträger
  bleiben, ebenso in Sicherungen des Rechners. Eine sichere Löschung kann eine
  Web-Anwendung nicht garantieren. Gegenmaßnahme ist eine
  Festplattenverschlüsselung des Geräts (Hinweis in
  `docs/migration-v2.5.md`).
- Früher erstellte Exporte, PDFs und die verknüpfte Datei bleiben
  unverschlüsselt.
- Daten in anderen Browsern oder Profilen werden erst dort beim ersten Öffnen
  migriert.
