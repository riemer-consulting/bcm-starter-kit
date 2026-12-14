# 04 — Security-Audit (SEC-01 bis SEC-08)

Status je Prüfbereich: PASSED, CONFIRMED (Befund), NOT TESTED oder NOT APPLICABLE.
Befund-IDs verweisen auf [11_FINDINGS_REGISTER.md](11_FINDINGS_REGISTER.md).

| Bereich | Prüfung | Rolle | Ergebnis |
|---|---|---|---|
| **SEC-01 Injection / XSS** | Alle 19 `innerHTML`-Senken auf Eingabequellen geprüft | A | PASSED, bis auf Inline-Handler |
| | Inline-Handler: 175 Templates, 1.962 Laufzeit-Instanzen, 10 Payload-Klassen | A, B | **CONFIRMED SEC-XSS-01** (C7/Q10/C9) → behoben, 0 Treffer |
| | Weitere Ausgabekontexte: Druck/PDF, GF-Ansicht, Workshop, Suche, Befehlspalette, Toasts (`textContent`), Import-Hinweise | B | PASSED |
| | DOM-XSS-Senken (`eval`, `Function`, `document.write`, `insertAdjacentHTML`, `outerHTML`, `srcdoc`) | A | PASSED (0 Vorkommen im App-Code) |
| | `safeUrl()`: `javascript:`, `vbscript:`, `data:text/html`, `data:image/svg+xml`, Groß- und Kleinschreibung, führende Leerzeichen | B | PASSED |
| | Attribut-Injection über IDs (`SAFE_ENTITY_ID_RE`, Remap) | B | PASSED (alle Entitätsarten inkl. Reviews, Parkplatz, Canvas, Abhängigkeiten) |
| | `meta.accent` (CSS-Kontext), `meta.version` (Dateiname/HTML) | B | PASSED (Whitelist/Zahl) |
| **SEC-02 Import / Deserialisierung** | Größenlimit, Mengenlimits, Textkürzung | B | PASSED |
| | Prototype Pollution (flach, verschachtelt, meta, über 50 Ebenen) | C | PASSED |
| | Typverwirrung, `null`, Primitive, falsche Arrays | C | PASSED (sauber abgelehnt) |
| | Unbekanntes oder zu neues Schema → Recovery statt Absturz | C | PASSED (Startup-Regression) |
| **SEC-03 Kryptografie** | Algorithmen, Parameter, Zufall, KDF-Grenzen, Passwortpolitik | A | PASSED |
| | Präparierte KDF-Rundenzahl (DoS) | C | PASSED (max. 873 ms, asynchron) |
| | Authentizität der Header-Parameter (kein AAD) | A | Hinweis: Eine Manipulation von Salt, IV oder Runden führt nur zum Entschlüsselungsfehler, nicht zur Schwächung. Kein Befund. |
| **SEC-04 Konfiguration / Härtung** | Content-Security-Policy | F | **CONFIRMED SEC-CSP-01** → ergänzt |
| | `'unsafe-inline'` architekturbedingt | F | **SEC-INL-01** (offen, Vorschlag) |
| | `target="_blank"` mit `noopener` | A | PASSED (4/4) |
| | Clickjacking | – | NOT APPLICABLE (`file://`, kein Server) |
| **SEC-05 Datenexport** | CSV-Formel-Injection | B | **CONFIRMED SEC-CSV-01** → behoben |
| | Download-Dateinamen | B | PASSED (`safeFilenameBase`, numerische Version) |
| | Recovery-Rohdaten-Download | B | PASSED (Blob, keine Ausführung) |
| **SEC-06 Netzwerk** | Netzwerkzugriffe per Skript | A | PASSED (keine) |
| | Externe Ressourcen beim Öffnen fremder Dateien | E | **CONFIRMED PRIV-02** → behoben |
| | Manuelle Logo-URL (auch `http:`) | E | SEC-URL-01 (akzeptiert, dokumentiert) |
| **SEC-07 Authentifizierung / Autorisierung** | – | – | NOT APPLICABLE (Einzelplatz-Datei ohne Konten) |
| **SEC-08 Geheimnisse / Repository** | Arbeitsbaum und 51 Commits | G | PASSED (keine Geheimnisse) |
| | Meldeweg für Schwachstellen | H | **CONFIRMED OPS-01** (deaktiviert) |
| | Branch-Protection, Secret Scanning | G | NOT TESTED (HTTP 403) |

## Root-Cause-Analyse SEC-XSS-01

Die Anwendung hatte nachweislich ein bewusstes XSS-Härtungsprogramm (v1.2.0
`safeJsString`, v2.2.0 ID- und Meta-Normalisierung, Selbsttests mit
XSS-Payloads). Die Lücke entstand an der Nahtstelle zweier Kontexte:

1. Der JS-String-Kontext wurde korrekt behandelt (`'` → `\'`).
2. Der umgebende HTML-Attributkontext wurde nur für `"` berücksichtigt
   (`"` → `&quot;`). Zeichenreferenzen wurden nicht berücksichtigt.
3. Die vorhandenen Selbsttests prüften `escapeHtml()` mit klassischen
   Payloads, aber nicht die Kombination aus `safeJsString()` und HTML-Parser.

Lehre für die Weiterentwicklung: Jede Escaping-Funktion braucht einen Test,
der die Ausgabe durch den **echten** Parser schickt. Der neue Selbsttest
macht genau das, mit einem `<template>`-Element, inert und CSP-verträglich
ohne `eval`.
