# 05 — Datenschutz-Audit (PRIV-01)

> Hinweis: Die folgende Einordnung ist eine fachlich-technische Bewertung
> und keine Rechtsberatung. Für die verbindliche Bewertung im Einsatz
> (Verzeichnis von Verarbeitungstätigkeiten, ggf. DSFA, TOM) sind der
> Datenschutzbeauftragte bzw. die zuständige Fachabteilung einzubeziehen.

## Rolle der Software

Das Starter Kit ist ein lokal laufendes Werkzeug ohne Server. Verantwortlich
im Sinne der DSGVO ist die einsetzende Organisation. Der Herausgeber
verarbeitet keine Daten, weil die App keine Daten überträgt (verifiziert:
keine Netzwerkzugriffe per Skript). Damit ist keine Auftragsverarbeitung
gegeben.

## Datenflüsse mit Personenbezug

| Ort | Inhalt | Schutz | Bewertung |
|---|---|---|---|
| localStorage `bcm_workbook_v1` | vollständiger Arbeitsstand | Betriebssystem- und Profilschutz, Klartext | PRIV-03 (Restrisiko, dokumentiert) |
| `bcm_autobackup_1…5` | bis zu 5 Vollkopien | wie oben | wurden bis 2.4.1 bei der Bereinigung nicht gelöscht → PRIV-01 (behoben) |
| `bcm_workbook_recovery_*` | Rohdaten nicht ladbarer Stände | wie oben, bleiben bis zur manuellen Löschung | seit 2.4.2 bei der Bereinigung gelöscht |
| IndexedDB `bcm_workbook_handles` | nur der Datei-Handle, keine Inhalte | – | PASSED |
| JSON-Export | Klartext | Verantwortung der Nutzenden, dokumentiert | Hinweis |
| Verschlüsselter Export | AES-GCM | Passwort ab 12 Zeichen | PASSED |
| CSV und PDF | Auszüge | Verantwortung der Nutzenden | Hinweis |
| Externe Logo-URL | IP-Adresse und Zeitpunkt an den Logo-Host | – | PRIV-02 (Import, behoben); SEC-URL-01 (manuell, akzeptiert) |

## Prüfpunkte

| Prüfpunkt | Ergebnis |
|---|---|
| Keine Telemetrie, keine Analytics, keine Drittanbieter | PASSED (statisch und dynamisch: 0 externe Requests im Normalbetrieb) |
| Datenminimierung: personenbezogene Felder optional, Kennzeichnung „personenbezogen“ an Ressourcen | PASSED |
| Löschbarkeit: „Für Weitergabe bereinigen“ | v2.4.1 **CONFIRMED PRIV-01** → v2.4.2 PASSED |
| Einzelne Sicherungen und Recovery-Daten löschbar | PASSED (Einstellungen → Wiederherstellung und Sicherungen) |
| Transparenz: Speicherorte in der App und der Doku erklärt | PASSED. Die Doku-Zusage „no network requests“ ist um die Logo-URL präzisiert. |
| Privacy by Default: kein Netzabruf durch fremde Dateien | v2.4.1 **CONFIRMED PRIV-02** → v2.4.2 PASSED |
| Verschlüsselung für die Weitergabe | PASSED |
| Verschlüsselung at rest im Browser | nicht vorhanden (PRIV-03, Vorschlag) |
| Personenbezug im öffentlichen Repository | Nur `@example.com` und Platzhalter. Die Namen im Demo-Workbook sind vermutlich fiktiv (PRIV-04, Bestätigung offen). Der Projektautor ist bewusst als Urheber genannt (Apache-2.0-NOTICE). |

## Restrisiken für Einsatzentscheidungen

1. **Geteilte Geräte oder Profile:** Daten bleiben bis zur Bereinigung im Klartext im Browser. Empfehlung für den Einsatz:
   - nur auf persönlichen, verwalteten Geräten nutzen;
   - nach Abschluss „Erst als JSON sichern, dann bereinigen“ ausführen.
2. **`file://`-Ursprung:** Chromium teilt den localStorage zwischen allen lokal geöffneten HTML-Dateien (nachgewiesen, 13_TEST_EVIDENCE E-12). Eine andere, bösartige lokale HTML-Datei kann den Stand lesen. Empfehlung:
   - keine HTML-Dateien unbekannter Herkunft im selben Browserprofil öffnen;
   - alternativ das Starter Kit über einen lokalen Webserver mit eigenem Ursprung betreiben.
3. **Weitergabe von Exporten:** Für Dritte nur den verschlüsselten Export verwenden. Das Passwort ist auf einem anderen Kanal zu übermitteln.
