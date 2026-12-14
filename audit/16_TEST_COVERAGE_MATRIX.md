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
