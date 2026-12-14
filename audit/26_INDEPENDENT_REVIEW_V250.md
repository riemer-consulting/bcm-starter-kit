# 26 — Unabhängiger Review v2.5.0 (Abschnitt 12 des Auftrags)

**Prüfgegenstand:** `bcm-starter-kit.html` v2.5.0, Commit `0f0533b`
(Stand vor dem Review), Werkzeuge, CI-Workflow und Dokumentation.
**Korrekturstand:** Commit `07a9413` (Branch `release/v2.5.0-rc`, lokal).
**Datum:** 14.12.2026.
**Testdaten:** ausschließlich synthetisch (Demo-Workbook, Marker `SYNTH-…`,
Testpasswörter). Kein Netzwerkzugriff aus den Tests (Anfragen werden lokal
beantwortet und gezählt), keine Repository-Änderungen durch die Prüfer.

## 1. Grad der Unabhängigkeit

| Merkmal | Ausprägung |
|---|---|
| Prüfer | vier getrennt gestartete Agenten-Instanzen (Rollen siehe unten), danach eine fünfte für den Nachtest (Abschnitt 5) |
| Kontext | jede Instanz erhielt nur Auftrag, Dateipfade und Bedrohungsmodell, **nicht** die Schlussfolgerungen der Entwicklung oder der anderen Prüfer |
| Werkzeuge | eigene Prüfskripte (Playwright/Chromium über `file://`), eigene Fremddatei-Simulation, Quelltextanalyse |
| Grenze | alle Prüfer sind Instanzen derselben Modellfamilie wie die Entwicklung. Das ist **keine** menschliche oder organisatorisch unabhängige Prüfung im Sinne eines externen Penetrationstests. Systematische blinde Flecken dieser Modellfamilie sind nicht ausgeschlossen. |
| Bewertung | **Unabhängigkeit: mittel** (getrennte Ausführung und Perspektive, gleiche Modellbasis). Für eine Freigabe mit hohem Schutzbedarf wird ein externer menschlicher Review empfohlen (siehe 27, offene Maßnahme M-5). |

Rollen nach Abschnitt 12 des Auftrags:

| Rolle | Instanz | Schwerpunkt |
|---|---|---|
| A Security Architect, C Krypto | Krypto/Datenschutz | Verschlüsselung, Schlüsselverwaltung, Migration, Speicherzustände |
| B Red Team, D Web-Security | Red Team | Angriffe einer fremden lokalen Datei, Injektion, CSP-Abflusskanäle |
| E QA, F Engineering | Engineering/QA | Funktionsgleichheit gegenüber 2.4.2, Datenverlust, Testqualität |
| G DevSecOps, H Release | DevSecOps | CI, Release-Werkzeug, Reproduzierbarkeit, Dokumentation des Prozesses |

## 2. Ergebnis der ersten Runde

Die erste Runde hat **erhebliche Mängel** gefunden. Die Kryptografie selbst
(AES-256-GCM, AAD, PBKDF2, nicht exportierbarer Schlüssel, keine
Klartextschlüssel) wurde von allen Prüfern als korrekt bestätigt. Die Mängel
lagen in der Logik **um** die Verschlüsselung herum, in der Darstellung
gespeicherter Daten und im Release-Werkzeug.

Kennungen: RT = Red Team, CR = Krypto/Datenschutz, ENG = Engineering/QA,
DSO = DevSecOps. Mehrfach gefundene Mängel sind zusammengefasst.

| ID | Schwere | Befund | Nachweis | Korrektur | Nachtest |
|---|---|---|---|---|---|
| RT-P0 / CR-P1-1 | **P0** | Nicht authentifiziertes Feld `migration:"pending"` im Tresor-Datensatz: Eine fremde Datei konnte Arbeitsstand und alle Sicherungen beim nächsten Entsperren durch eigenen Klartext ersetzen. In Verbindung mit RT-P1 entstand eine Phishing-Kette, die das Passwort abgriff (PoC: Klartext-Entschlüsselung des Originalstands). | CONFIRMED (PoC) | Migrationszustand nur noch aus dem verschlüsselten Eintrag `vaultstate`; Klartext überschreibt nie einen verschlüsselten Eintrag (eindeutige Recovery-Namen, inhaltsgleiche Daten nur einmal); Hinweisdialog | T-26 |
| RT-P1 | P1 | Unmaskierte Ausgabe von Statuswerten (Badges, Drucktabellen) und Ladewege ohne Importprüfung (Laden nach Entsperren, Version, Sicherung, Recovery, Tab-Übernahme) | CONFIRMED (auch über eine präparierte Datei + Versionswiederherstellung, ohne lokale Fremddatei) | `normalizeForState()` für alle Wege nach `STATE`; Maskierung aller betroffenen Senken; `setPath` lehnt `__proto__`/`constructor`/`prototype` ab | T-27, Selbsttests |
| ENG-P1-1 | P1 | Sperren während eines Schreibvorgangs in die verknüpfte Datei schrieb einen leeren Stand in die Datei | CONFIRMED | Inhalt wird zu Beginn des Speicherns festgehalten; Sperren wartet auf laufende Speichervorgänge | Code-Review, T-31 |
| ENG-P1-2 / RT-P2 | P1 | Workshop-Modus und Befehlspalette blieben nach dem Sperren sichtbar; Palette führte Aktionen aus | CONFIRMED | Sperren schließt Overlays und Palette, setzt Tastatur-Handler zurück | T-32 |
| ENG-P1-3 / CR-P2-4 | P1 | „Passwort vergessen → alles löschen“ behielt die Dateiverknüpfung; nach Neubeginn konnte die (evtl. einzige) Klartextdatei überschrieben werden | CONFIRMED (Ersatz-Handle) | Bereinigung löscht die Verknüpfung in IndexedDB | T-35 |
| CR-P2-1 / RT-P2 | P2 | Passwortwechsel erneuerte den Datenschlüssel nicht; alter Datensatz + altes Passwort lasen neue Daten | CONFIRMED | `rotateVaultKey()`: neuer DEK, neue Tresor-ID, synchroner Austausch, Rückschreiben bei Fehler, andere Tabs sperren | T-28 |
| CR-P2-2 | P2 | Wettlauf mit einer schreibenden Altversion während der Migration: neuerer Stand ging verloren, Erfolg wurde gemeldet | CONFIRMED (Simulation) | Erfassung nach der Schlüsselableitung, Vergleichen-und-Löschen, weiterer Durchlauf als Recovery | T-30 |
| CR-P2-3 | P2 | Gelöschter Tresor-Datensatz führte zur Neueinrichtung (Daten danach unlesbar); gelöschter Arbeitsstand öffnete still leer | CONFIRMED | Modus „Schlüsseldaten fehlen“; Integritätshinweis bei fehlendem Arbeitsstand | T-29 |
| CR-P2-5 / ENG-P2-5 | P2 | Voller Speicher während der Migration: Entsperren scheiterte dauerhaft mit englischer Fehlermeldung | CONFIRMED | Entsperren gelingt trotzdem; Klartext bleibt; deutscher Hinweis mit Abhilfe | Code-Review, T-11 |
| ENG-P2-4 / CR-P3-2 | P2 | Sperren verwarf nicht speicherbare Änderungen | CONFIRMED | Sperren wird verweigert; Hinweis mit Export, Wiederholen oder ausdrücklichem Verwerfen; automatische Sperre wird ausgesetzt | T-31, T-10 (verschärft) |
| ENG-P2-6 / CR-P3-1 | P2 | Jeder Speichervorgang einer offenen Altversion erzeugte einen neuen Recovery-Eintrag (Speicher läuft voll) | CONFIRMED | Deduplizierung, Obergrenze 10, Hinweis nur einmal | T-36 |
| ENG-P2-7 | P2 | **Regression:** Doppelklick auf „Weiter“ beim ersten Import ergab einen leeren Stand | CONFIRMED (Vergleich mit 2.4.2) | Sperre gegen parallele Aufrufe, `PENDING_IMPORT` vor dem `await` gesichert | T-33 |
| ENG-P2-8 | P2 | Fehlgeschlagene Sicherungen wurden als erfolgreich gemeldet; der Spiegel zeigte nie gespeicherte Sicherungen | CONFIRMED | Warten auf den Schreibvorgang; Spiegel wird bei Fehlern zurückgesetzt; Meldungen bei Migrations-, Bereinigungs- und Intervallsicherung | Code-Review, T-11 |
| RT-P2 | P2 | CSP-Abflusskanäle nach einer Injektion: `img-src https:`, injiziertes `<style>` | CONFIRMED | `img-src data:`, `style-src-elem` per Hash; Logo per Internetadresse entfällt | T-37, T-24, S-02 |
| DSO-P1-1 | P1 | Release-Inhalt aus dem Arbeitsverzeichnis; Manifest meldete „sauber“ trotz Änderungen | CONFIRMED | Inhalt aus `git ls-files`/`git show HEAD:`; Abbruch bei Änderungen | Negativtests, `--verify` |
| DSO-P2-1 | P2 | `rmSync` auf beliebige Ausgabepfade, Pfad-Traversal über `--label` | CONFIRMED | Markerdatei, Verweigerung fremder/sensibler Ordner, Label-Prüfung | Negativtests |
| DSO-P2-2 / P3-2 | P2 | CRLF-Checkout brach Hash und Reproduzierbarkeit | CONFIRMED | Git-Blobs als Quelle, `.gitattributes`, Hash über LF-normalisierten Text | CRLF-Test |
| DSO-P2-3 | P2 | Signatur nicht prüfbar (kein veröffentlichter Schlüssel, Format undokumentiert) | CONFIRMED | Dokumentiert (`allowed_signers`, Prinzipal, Namensraum); Veröffentlichung eines Schlüssels ist offene Maßnahme | Doku |
| DSO-P2-4 | P2 | Widersprüche in `docs/release-process.md` („kein Build-Schritt“, „keine CI“) | CONFIRMED | Überarbeitet | Doku |
| CR-P3-3 / ENG-P3-10 | P3 | Bereinigung konnte durch laufende Schreibvorgänge Chiffretext zurücklassen | CONFIRMED | Sperr-Generation, zuerst sperren, Nachlauf-Bereinigung | T-12, T-19 |
| ENG-P3-9 | P3 | „Datei öffnen“ übernahm Stand und Verknüpfung vor dem Speichern | LIKELY | Speichern zuerst | Code-Review |
| RT-P3 / CR-P4 | P3 | Sperr- und Bereinigungssignale fälschbar | CONFIRMED | Sperrsignal unter dem DEK authentifiziert; Bereinigung nur bei fehlendem Tresor | T-34 |
| RT-P3 | P3 | `setPath` ohne Schutz vor Prototyp-Verunreinigung | CONFIRMED | Schutz + Selbsttest | Selbsttest |
| DSO-P3-x | P3 | Inhaltsscan (E-Mail-Regex, Dotfiles), CSP-Werkzeug (Kommentare), 0 Tests = Erfolg, SBOM `bom-ref`, CI-Trigger/Nebenläufigkeit, Links | CONFIRMED | behoben | Negativtests, S-01 |
| DSO-P3-9 | P3 | Aktualität des Handbuch-PDFs nicht prüfbar | CONFIRMED | Quellen-Prüfsumme + statische Prüfung S-10, `SOURCE_DATE_EPOCH` | S-10 |
| ENG-P4 | P4 | Wiederholte Migrationssicherung bei jedem Entsperren; Startup-Test ignorierte Konsolenfehler; S-03 übersah Handler ohne Anführungszeichen; T-10 prüfte keine ungespeicherte Änderung | LIKELY/CONFIRMED | behoben | Startup-Regression (Neustart aus verschlüsseltem Bestand), S-03, T-10 |
| CR-P4, RT-P4 | P4 | Passwortregel nur Länge; Kompression verrät Größen; Speicherbereinigung in JS nicht deterministisch; Fehlversuchszähler pro Seite; v2.4.2-Bereinigung lässt verschlüsselte Einträge liegen; Selbsttest kann Zustand nach Sperre wiederherstellen (Hypothese) | dokumentiert | als Grenzen in Handbuch 33, 19, 20, Migrationsanleitung beschrieben bzw. akzeptiert | – |
| ENG (Testqualität) | P4 | T-16 klickt nur in `#app`; feste Wartezeiten; viele Tests rufen `App.*` direkt | dokumentiert | bewusst akzeptiert; die neuen Tests decken Overlays, Doppelaufrufe, Speicherfehler und Fremddatei-Szenarien ab | – |

## 3. Bewusst akzeptierte bzw. nicht vollständig behobene Punkte

| Punkt | Begründung |
|---|---|
| Rückspiel eines älteren, echten Chiffretexts | In einem rein lokalen Speicher, den Dritte vollständig zurücksetzen können, technisch nicht erkennbar. Dokumentiert. |
| Löschen einzelner Sicherungen | Wird nicht gemeldet (nur fehlender Arbeitsstand und fehlende Schlüsseldaten). Absicherung: Exporte. |
| Denial of Service durch fremde Dateien (Speicher füllen, Einträge löschen) | nicht verhinderbar; dokumentiert. |
| `style`-Attribute erlaubt | Umbau wäre ein Redesign; ohne `<style>`-Elemente und Bildabrufe nur Layout-Manipulation. |
| Navigation über injiziertes `<meta refresh>` | per Meta-CSP nicht steuerbar; setzt eine Injektion voraus, die ausgeschlossen ist. |
| Passwortqualität nur über Länge | bewusst einfach gehalten; Empfehlung Passwort-Manager/Passphrase im Handbuch. |
| Logo per Internetadresse entfällt | **Funktionsänderung** zugunsten des Datenschutzes; Hochladen bleibt; bestehende Adressen bleiben als Text erhalten. |

## 4. Nachtest

Alle Korrekturen sind durch automatisierte Tests abgesichert (T-24, T-26 bis
T-37, S-02, S-03, S-10, zwei neue Selbsttests, erweiterte Startup-Regression).
Ergebnisse der Gesamtregression: siehe [27](27_RELEASE_CANDIDATE_V250.md).

Ein **zweiter, unabhängiger Prüfdurchlauf** gegen den korrigierten Stand
(Commit `07a9413`) prüfte gezielt, ob die Korrekturen umgangen werden können
und ob neue Fehler entstanden sind. Ergebnis: siehe Abschnitt 5.

## 5. Zweiter Prüfdurchlauf (Nachtest gegen Commit `07a9413`)

Eine weitere, getrennt gestartete Instanz (Rollen B, C, E kombiniert) prüfte,
ob die Korrekturen umgangen werden können. Sie erhielt die Befundliste der
ersten Runde, aber nicht die Testergebnisse der Entwicklung.

### Ergebnis je Korrektur der ersten Runde

| Korrektur | Ergebnis |
|---|---|
| Migrationsstatus nur aus `vaultstate` | **umgangen** (N1): Zurückspielen eines echten `pending`-Chiffretexts |
| Keine Markup-Injektion aus gespeicherten Daten | **hält**: 1.137 Zeichenkettenfelder mit Nutzlast, 752 überstanden die Prüfung; alle 10 Ansichten, alle Prozessreiter, 32 Dialog-/Druckfunktionen, 38 globale Render-/Druckfunktionen, Palette und Suche — kein einziges erzeugtes Element |
| `setPath`-Schutz | hält |
| Schlüsselrotation | wirkt, aber zwei neue Mängel (N3, N4) |
| Migrations-Wettlauf | hält |
| „Schlüsseldaten fehlen“ | hält |
| Meldung bei fehlendem Arbeitsstand | **umgangen** (N2): Löschen von `vaultstate` mit dem Arbeitsstand |
| Dateiverknüpfung beim Neubeginn | hält |
| Sperren: Datenverlust, Reste im DOM | hält (manuell, automatisch, aus anderem Tab; mit Workshop, GF-Ansicht, KPI, Palette, Druck, Hilfe, Versionen) |
| Gefälschte Signale | hält (ein abgefangenes Sperrsignal kann 30 s lang erneut gesendet werden: nur Sperren) |
| CSP | hält |
| Import-Doppelklick, Sicherungsfehler | hält |

### Neue Befunde und Korrekturen

| ID | Schwere | Befund | Korrektur | Nachtest |
|---|---|---|---|---|
| N1 | P1 | Ein während der Umstellung abgefangener, echter `vaultstate`-Chiffretext (`pending`) ließ sich später zurückspielen; zusammen mit gelöschtem Arbeitsstand und abgelegtem Klartext wurde fremder Inhalt still zum Arbeitsstand | (a) Nach dem Entsperren wird Klartext **nie** automatisch Arbeitsstand, sondern nur Recovery-Eintrag; bei begonnener Umstellung ohne Arbeitsstand fragt ein Dialog (mit Kundenname und Prozessakten). (b) Nach Abschluss jeder Umstellung Schlüsselrotation: Chiffretexte der Umstellungsphase sind danach wertlos | T-38 |
| N2 | P2 | Löschen von `vaultstate` zusammen mit dem Arbeitsstand unterdrückte die Meldung dauerhaft | Fehlender Zustandseintrag wird gemeldet und neu angelegt; ein Tresor ab 2.5.0 hat immer Arbeitsstand und Zustandseintrag | T-39 |
| N3 | P2 | Entsperren in Tab B während eines Passwortwechsels in Tab A verschob alle Einträge in die Quarantäne (Datenverlust) | Web-Lock-Serialisierung (`navigator.locks`, wo verfügbar) und Prüfung auf geänderte Schlüsseldaten unmittelbar vor jeder Quarantäne | T-40 |
| N4 | P2 | Eine nach dem Austausch fehlschlagende Gegenprobe meldete „altes Passwort gilt weiter“, obwohl schon das neue galt | Gegenproben vor dem Austausch; danach nur Warnung „neues Passwort ist aktiv“ | Code-Review |
| N5 | P3 | Rückspiel älterer echter Chiffretexte (Arbeitsstand, Sicherungen, Einstellungen) | bereits als Restrisiko dokumentiert; N1 zeigte, dass es sich mit dem Umstellungszustand verbinden ließ — diese Verbindung ist durch N1 (a)+(b) beseitigt. Ein Versionszähler je Eintrag ist als Weiterentwicklung vorgemerkt | – |
| N6 | P4 | Ein Selbsttest ersetzte `STATE` über ein `await` hinweg; ein Speichern in diesem Fenster hätte den synthetischen Stand gespeichert | Speichern und Sperren warten, solange der Selbsttest den Zustand ersetzt | T-17 |
| – | Hypothese | Erzwungene Sperre über geänderte Tresor-ID verwirft ungespeicherte Änderungen | nicht reproduzierbar (Ergebnis „erhalten“); bleibt Hypothese | – |

### Bewertung

Die zweite Runde fand keine Umgehung der XSS- und CSP-Korrekturen, aber
erneut Schwächen in der Zustandslogik des Tresors. Das bestätigt die
Einschätzung aus Abschnitt 2: Der riskanteste Teil von v2.5.0 ist nicht die
Kryptografie, sondern die Behandlung eines Speichers, den Dritte beliebig
verändern können. Für diesen Teil wird vor einer Freigabe mit hohem
Schutzbedarf ein externer menschlicher Review empfohlen (27, F-7).
Ein dritter Prüfdurchlauf wurde nicht durchgeführt; die Korrekturen der
zweiten Runde sind durch T-38 bis T-40 und die Gesamtregression abgesichert.
