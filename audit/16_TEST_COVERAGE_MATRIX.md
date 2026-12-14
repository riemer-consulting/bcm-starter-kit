# 16 — Testabdeckungsmatrix

Legende: ● dynamisch geprüft · ◐ nur statisch geprüft · ○ nicht geprüft ·
– nicht anwendbar.

| Bereich | Funktion / Pfad | Statisch | Dynamisch (Chromium) | Firefox/Safari | Rolle | Ergebnis |
|---|---|---|---|---|---|---|
| SEC-01 | 10 Hauptansichten | ● | ● Fuzz, 1.962 Handler | ○ | A, B | SEC-XSS-01 → behoben |
| SEC-01 | 8 Prozess-Reiter × 3 Prozesse | ● | ● | ○ | B | PASSED |
| SEC-01 | Qualitätsprüfung „+ Maßnahme“ inkl. Dialog | ● | ● Klickpfad | ○ | B, C | SEC-XSS-01 → behoben |
| SEC-01 | Druck/PDF (4 Umfänge) | ● | ● | ○ | B | PASSED |
| SEC-01 | Workshop, GF-Ansicht, Suche, Befehlspalette, Hilfe | ● | ● | ○ | B | PASSED |
| SEC-01 | Modale Dialoge allgemein (Ressource/Maßnahme bearbeiten, Review → Maßnahme) | ● | ◐ | ○ | B | PASSED (statisch: IDs und Escaping) |
| SEC-02 | JSON-Import (UI) | ● | ● | ○ | B, C | PASSED |
| SEC-02 | Verschlüsselter Import | ● | ● (Roundtrip unter CSP) | ○ | A | PASSED |
| SEC-02 | Datei öffnen (File System Access API) | ◐ | ○ (Dateidialog headless nicht bedienbar) | – | – | NOT TESTED (dynamisch) |
| SEC-02 | Prototype Pollution, Typen, Limits | ● | ● | ○ | C | PASSED |
| SEC-03 | Kryptografie, Passwortpolitik | ● | ● | ○ | A | PASSED |
| SEC-04 | CSP | ● | ● | ○ | F | ergänzt, PASSED |
| SEC-05 | CSV-Export | ● | ● | ○ | B | SEC-CSV-01 → behoben |
| SEC-05 | JSON- und Recovery-Download | ● | ◐ | ○ | B | PASSED (statisch) |
| SEC-06 | Netzwerkverkehr im Normalbetrieb | ● | ● | ○ | E | PASSED (0 externe Requests) |
| SEC-06 | Logo-URL aus Import | ● | ● | ○ | E | PRIV-02 → behoben |
| SEC-07 | Authentifizierung | – | – | – | – | NOT APPLICABLE |
| SEC-08 | Geheimnisse in Repo und Historie | ● | – | – | G | PASSED |
| PRIV-01 | Bereinigen (nur bereinigen) | ● | ● | ○ | E | PRIV-01 → behoben |
| PRIV-01 | Bereinigen (erst sichern) | ● | ◐ | ○ | E | PASSED (statisch: nutzt denselben Löschweg) |
| PRIV-01 | `file://`-Ursprung | – | ● | ○ | E | CONFIRMED (Restrisiko) |
| REL-01 | Start mit leerem, altem, zu neuem und beschädigtem Stand | ● | ● | ○ | G | PASSED |
| REL-01 | Tab-Konflikt | ● | ○ | ○ | G | PASSED (statisch) |
| PERF-01 | 18-MB-Import, KDF-Maximum | – | ● | ○ | G | PASSED |
| QA-01 | Integrierte Selbstprüfung | ● | ● 135/135, auch unter CSP | ○ | H | PASSED |
| OPS-01 | GitHub-Einstellungen | – | ● API (teilweise 403) | – | G | OPS-01; Branch-Protection NOT TESTED |
| AI-01 | KI-Funktionen | – | – | – | – | NOT APPLICABLE |
| A11y | Barrierefreiheit | ○ | ○ | ○ | – | NOT TESTED (nicht im Auftrag) |

## Rollen-Gegenprüfung (Phase 6)

| Rolle | Gegenprüfung | Ergebnis |
|---|---|---|
| C Adversarial ↔ A Security Researcher | Funktioniert der Fix auch mit `&apos;`, `&#x27;`, `&#92;&#39;`, U+2028 und Backtick? | ja (Selbsttest-Payloads) |
| E Privacy ↔ G SRE | Nimmt die vollständige Bereinigung ein Sicherheitsnetz weg? | ja, bewusst. Absicherung über LÖSCHEN-Eingabe und Exportoption, dokumentiert in 08. |
| F Principal Engineer ↔ D Red Team | Ist die CSP ohne Bypass? | nein: `unsafe-inline`, `img-src https:` und Navigation bleiben (SEC-INL-01, ehrlich als Restrisiko geführt) |
| H QA ↔ alle | Erkennen die Tests den alten Fehler? | ja: 8 von 10 Sicherheitsprüfungen schlagen auf v2.4.1 fehl, der neue Selbsttest ebenfalls |
| Phase 8: unabhängiger Reviewer ↔ Audit | Halten die Korrekturen einer Prüfung ohne Kenntnis der Audit-Bewertung stand? | 2 substanzielle Lücken gefunden (Versions-Restore, Funktionsverlust Logo-URL) und behoben; siehe 13 E-13 |

## v2.5.0 — Testmatrix mit IDs (Stand Release Candidate 1)

Ergebnisse des abschließenden Laufs: [27](27_RELEASE_CANDIDATE_V250.md).
Legende: ● automatisiert · ✋ manuelle Checkliste (27) · – nicht anwendbar.
Chromium = Playwright 1.63.0 (Chromium 1243); WebKitGTK = 2.52.6 (WebKit-Engine,
**nicht** Safari); Firefox und echtes Safari konnten in der Prüfumgebung nicht
installiert werden (siehe 23).

### Ende-zu-Ende- und Sicherheitsszenarien (`test/e2e/suite.mjs`)

| ID | Anforderung | Szenario | Chromium | WebKitGTK | Firefox | Safari |
|---|---|---|---|---|---|---|
| T-01 | AP2 Einrichtung | Neuinstallation ohne Daten: Einrichtungsbildschirm, keine Daten gespeichert | ● | ● | ✋ | ✋ |
| T-02 | AP2 Einrichtung/Persistenz | Ersteinrichtung: Passwortregeln, Einrichtung, Persistenz über Neuladen | ● | ● | ✋ | ✋ |
| T-03 | AP2 kein Klartext at rest | Kein Klartext im dauerhaften Speicher (Arbeitsstand, Sicherungen, Versionen, Recovery, Einstellungen) | ● | ● | ○ | ○ |
| T-04 | AP2 Fremddatei liest nicht | Fremde lokale HTML-Datei kann aus dem gemeinsamen Speicher keine BCM-Daten lesen | ● | ● | ○ | ○ |
| T-05 | AP2 falsches Passwort | Falsches Passwort: keine Freigabe, Verzögerung ab dem 3. Fehlversuch | ● | ● | ✋ | ✋ |
| T-06 | AP2 Passwortwechsel | Passwortwechsel: altes Passwort ungültig, neues gültig, Daten unverändert | ● | ● | ✋ | ✋ |
| T-07 | AP2 Manipulationserkennung | Manipulierter Speicherstand wird erkannt, nicht geladen, in Quarantäne erhalten | ● | ● | ○ | ○ |
| T-08 | AP2 Migration | Migration v2.4.2 → v2.5.0 (Arbeitsstand, Sicherung, Recovery): verschlüsseln, prüfen, Klartext entfernen | ● | ● | ✋ | ✋ |
| T-09 | AP2 Migrationsabbruch | Abbruch der Migration: kein Datenverlust, Fortsetzung nach Neustart, nie als erfolgreich gemeldet | ● | ● | ○ | ○ |
| T-10 | AP2 Auto-Sperre, ungespeicherte Änderung | Automatische Sperre nach Inaktivität | ● | ● | ✋ | ✋ |
| T-11 | AP2 Speicher voll | Abbruch einer Speicherung (Speicher voll): Fehler sichtbar, kein Klartext, spätere Speicherung klappt | ● | ● | ○ | ○ |
| T-12 | AP2/PRIV-01 Bereinigung | Bereinigung (PRIV-01): danach keinerlei Daten und keine Schlüsseldaten | ● | ● | ○ | ○ |
| T-13 | PRIV-02 Snapshot | Versionswiederherstellung; manipulierter Snapshot mit externer Logo-URL (PRIV-02) | ● | ● | ○ | ○ |
| T-14 | AP1 präparierte Datei | Präparierte Workbook-Datei (SEC-XSS-01, Fuzz): keine Ausführung, keine on*-Attribute, Werte bleiben Daten | ● | ● | ○ | ○ |
| T-15 | AP1 CSP | CSP wirksam: Inline-Handler, injizierte Skripte, javascript:, fetch, http-Bilder blockiert; eval in Seitenskript blockiert | ● | ● | ✋ | ✋ |
| T-16 | AP1 Funktionsgleichheit | Funktionaler Durchlauf: alle Bedienelemente aller Ansichten anklickbar, keine Fehler, keine on*-Attribute | ● | ● | ✋ | ✋ |
| T-17 | Selbsttests | Integrierte Selbstprüfung vollständig bestanden | ● | ● | ✋ | ✋ |
| T-18 | Import Altformat | Import einer älteren Workbook-Datei (Schema 1) über den Dateidialog | ● | – (Download/Dateidialog/Netzwerkzähler nur im Chromium-Treiber) | ○ | ○ |
| T-19 | AP2 Tabs | Mehrere Tabs: Konfliktanzeige, Sperren sperrt alle Tabs, Bereinigung kann nicht durch zweiten Tab rückgängig gemacht werden | ● | – (Mehr-Tab/Netzwerkzähler nur im Chromium-Treiber) | ○ | ○ |
| T-20 | AP2 Browser-Neustart | Browser-Neustart (persistentes Profil): gesperrt, Entsperren liefert Daten | ● | – (persistentes Profil nur im Chromium-Treiber) | ○ | ○ |
| T-21 | Offline | Offline: vollständiger Arbeitsablauf ohne einen einzigen Netzwerkzugriff | ● | – (Mehr-Tab/Netzwerkzähler nur im Chromium-Treiber) | ○ | ○ |
| T-22 | AP2 Export/Import | Export/Import: unverschlüsselter Export gekennzeichnet, verschlüsselter Export → Import Roundtrip, CSV neutralisiert | ● | – (Download/Dateidialog/Netzwerkzähler nur im Chromium-Treiber) | ✋ | ✋ |
| T-23 | Bereinigung mit Download-Fehler | Fehlerhafter Download bei „Erst sichern, dann bereinigen“: deutliche Warnung, Abbruch löscht nichts | ● | – (Download/Dateidialog/Netzwerkzähler nur im Chromium-Treiber) | ○ | ○ |
| T-24 | Datenschutz Logo | Logo: keine Netzabrufe (auch nicht für https-Adressen), Hinweis bei Altwert, hochgeladenes Logo (data:) angezeigt | ● | – (Download/Dateidialog/Netzwerkzähler nur im Chromium-Treiber) | ○ | ○ |
| T-25 | AP2 echte Altversion | Ältere Version (echte v2.4.2-Datei): Migration, Koexistenz, paralleles Klartext-Schreiben wird übernommen | ● | – (benötigt Chromium-Profil) | ○ | ○ |
| T-26 | Review RT-P0/CR-P1-1 | Fremde Datei: gefälschtes Migrations-Flag + Klartext ersetzt weder Arbeitsstand noch Sicherungen (RT-P0/CR-P1-1) | ● | ● | ○ | ○ |
| T-27 | Review RT-P1 | Präparierte Daten auf allen Wegen nach STATE (Laden, Recovery, Sicherung, Version) werden wie ein Import geprüft — kein Markup (RT-P1) | ● | ● | ○ | ○ |
| T-28 | Review CR-P2-1 | Passwortwechsel erneuert den Datenschlüssel: alter Schlüsseldatensatz + altes Passwort öffnen neue Daten nicht (CR-P2-1) | ● | ● | ○ | ○ |
| T-29 | Review CR-P2-3 | Gelöschter Arbeitsstand wird gemeldet; gelöschte Schlüsseldaten führen nicht zur Neueinrichtung (CR-P2-3) | ● | ● | ○ | ○ |
| T-30 | Review CR-P2-2 | Ältere Version schreibt während der Migration: neuerer Stand geht nicht verloren (CR-P2-2) | ● | ● | ○ | ○ |
| T-31 | Review ENG-P2-4 | Sperren bei fehlgeschlagener Speicherung: nicht gesperrt, Warnung, nach Behebung gespeichert (ENG-P2-4/CR-P3-2) | ● | ● | ○ | ○ |
| T-32 | Review ENG-P1-2 | Sperren schließt Workshop-Modus und Befehlspalette; nichts bleibt sichtbar (ENG-P1-2/RT-P2) | ● | ● | ○ | ○ |
| T-33 | Review ENG-P2-7 | Doppelklick/parallele Aufrufe beim Import ergeben keinen leeren Stand (ENG-P2-7) | ● | ● | ○ | ○ |
| T-34 | Review RT-P3 | Gefälschte Sperr- und Bereinigungssignale einer fremden Datei werden ignoriert (CR-P4/RT-P3) | ● | – (Mehr-Tab/Netzwerkzähler nur im Chromium-Treiber) | ○ | ○ |
| T-35 | Review CR-P2-4 | „Passwort vergessen → alles löschen“ entfernt auch die gespeicherte Dateiverknüpfung (CR-P2-4/ENG-P1-3) | ● | ● | ○ | ○ |
| T-36 | Review CR-P3-1 | Fortlaufend schreibende ältere Version: inhaltsgleiche Fassungen einmal, insgesamt begrenzt (CR-P3-1/ENG-P2-6) | ● | – (Mehr-Tab/Netzwerkzähler nur im Chromium-Treiber) | ○ | ○ |
| T-37 | Review RT-P2 | CSP: injiziertes <style>-Element wird nicht angewendet, eigenes Stylesheet und style-Attribute schon (RT-P2) | ● | ● | ○ | ○ |
| T-38 | Nachtest N1 | Begonnene Umstellung: Klartext nie automatisch Arbeitsstand (Angebot), zurückgespielter Umstellungszustand wirkungslos | ● | ● | ○ | ○ |
| T-39 | Nachtest N2 | Gelöschter Zustandseintrag zusammen mit dem Arbeitsstand wird gemeldet und neu angelegt | ● | ● | ○ | ○ |
| T-40 | Nachtest N3 | Entsperren in Tab B während Passwortwechsel in Tab A: keine Quarantäne, kein Datenverlust | ● | – (Mehr-Tab nur im Chromium-Treiber) | ○ | ○ |

○ = nicht geprüft (nur über die WebKit-/Chromium-Ergebnisse abgeleitet).

### Statische Prüfungen (`test/static/checks.mjs`)

| ID | Prüfung |
|---|---|
| S-01 | CSP-Hashes passen zu Skript und Stylesheet; genau ein Skript- und ein Style-Element ohne Attribute |
| S-02 | CSP restriktiv: `script-src` nur Hash, `default-src`/`connect-src`/`object-src`/`base-uri`/`form-action`/`frame-src`/`worker-src` `'none'`, `img-src data:`, `style-src-elem` nur Hash |
| S-03 | keine Inline-Event-Handler im Markup und in erzeugtem Markup (mit und ohne Anführungszeichen) |
| S-04 | keine dynamische Code-Erzeugung (`eval`, `new Function`, String-Timer, `javascript:`-Zuweisungen, `insertAdjacentHTML`, `document.write`) |
| S-05 | `localStorage.setItem` nur über freigegebene Pfade; `bcm_workbook_v1` nur Platzhalter; kein sessionStorage/Cookie/Cache |
| S-06 | Syntaxprüfung des Anwendungsskripts |
| S-07 | Versionskonsistenz App/CHANGELOG/README/Handbuch |
| S-08 | LF-Zeilenenden erzwungen |
| S-09 | keine externen Ressourcen im Markup |
| S-10 | Handbuch-PDF aktuell (Quellen-Prüfsumme) |

### Weitere automatisierte Nachweise

| ID | Prüfung | Werkzeug |
|---|---|---|
| R-01 | Programmstart in 6 Speicherzuständen + Neustart aus verschlüsseltem Bestand, ohne Seiten- und Konsolenfehler | `test/regression-chrome-startup.mjs` |
| R-02 | Sicherheitsauswahl (19 Szenarien) | `test/regression-security.mjs` |
| R-03 | Integrierte Selbstprüfung, 142 Tests (in T-17 in Chromium und WebKitGTK) | Strg+Alt+T |
| R-04 | Release reproduzierbar, Prüfsummen, Inhaltsscan | `tools/release/build-release.mjs --verify` |
| R-05 | CSP-Werkzeug: CRLF, auskommentierte Meta-Tags | `tools/build/csp.mjs` (Negativtests, 25) |
| R-06 | Release-Werkzeug: verschmutzter Arbeitsstand, Pfad-Traversal, fremder Ausgabeordner, `--verify --sign` | Negativtests (25) |
| R-07 | Semantische Gleichheit aller 1.064 Handler gegenüber v2.4.2; Crawler (868 Klicks, 235 Änderungen) | Entwicklungsnachweis (DEVLOG Schritt 2) |
