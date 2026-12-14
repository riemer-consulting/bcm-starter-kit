# 06 — Codequalität (QA-01)

| Aspekt | Beobachtung | Bewertung |
|---|---|---|
| Struktur | Eine Datei, ca. 11.200 Zeilen Skript, ein globales `App`-Objekt als Schnittstelle, reine Funktionen für Berechnungen | angemessen für das Ziel „eine portable Datei“, aber hohe kognitive Last |
| Dokumentation im Code | Durchgängig JSDoc, ausführliche Begründungen für Sicherheitsentscheidungen, versionierter Changelog im Kopf | gut |
| Sicherheitshelfer | Zentrale Helfer (`escapeHtml`, `safeJsString`, `safeUrl`, `safeAttribute`), dazu DOM-Helfer für neuen Code | gut; die Lücke in `safeJsString` ist behoben |
| Rendering-Muster | HTML per String-Konkatenation mit 175 Inline-Handler-Templates; jede Stelle muss korrekt escapen | Risiko für künftige Fehler (SEC-INL-01) |
| Fehlerbehandlung | `try/catch` um Storage-Zugriffe, Recovery-Pfade, nutzerverständliche Meldungen | gut |
| Syntax und Start | `node --check` auf das extrahierte Skript ohne Fehler; Startup-Regressionstest grün | PASSED |
| Konsistenz Doku ↔ Code | QA-01 (CSV-Kommentar, behoben), PRIV-01 (Bereinigung, behoben), Doku-Zusage „no network requests“ (präzisiert) | nach Korrektur konsistent; DOC-01 (PDF) offen |
| Tests | 135 integrierte Selbsttests (synthetisch, ohne Mutation von `STATE`), 2 Browser-Regressionsskripte | gut; es fehlt eine automatische Ausführung (OPS-02) |

## Hinweis aus der Korrektur (Regel 20)

Beim Einfügen der Korrektur gelangten echte U+2028-Zeichen (Zeilentrenner)
statt der Escape-Sequenz in ein Regex-Literal. Das Skript war dadurch
syntaktisch ungültig. Der Fehler wurde durch `node --check` vor jedem
weiteren Test erkannt und behoben.

Empfehlung für Maintainer: Vor jedem Commit das Inline-Skript extrahieren
und mit `node --check` prüfen (Teil des CI-Vorschlags in OPS-02).
