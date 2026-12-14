# 14 — Remediation-Roadmap

Aufwand in Personentagen (PT). „Erledigt“ bedeutet: in v2.4.2 umgesetzt und
verifiziert.

## Sofort (erledigt bzw. ≤ 1 Tag)

| Maßnahme | Befund | Aufwand | Status / Verantwortlich |
|---|---|---|---|
| `safeJsString()` kontextsicher machen, Selbsttest | SEC-XSS-01 | 0,25 | **erledigt** |
| Vollständige Bereinigung inkl. Sicherungen | PRIV-01 | 0,25 | **erledigt** |
| Externe Logo-URL beim Import verwerfen | PRIV-02 | 0,25 | **erledigt** |
| CSV-Formel-Neutralisierung | SEC-CSV-01 | 0,1 | **erledigt** |
| CSP ergänzen | SEC-CSP-01 | 0,25 | **erledigt** |
| Sicherheits-Regressionstest `test/regression-security.mjs` | alle | 0,5 | **erledigt** |
| Doku: Bereinigung, Logo-URL, gemeinsamer `file://`-Ursprung, SECURITY.md | PRIV-01/02/03 | 0,25 | **erledigt** |
| v2.4.2 auf `main` veröffentlichen | SEC-XSS-01 | 0,05 | erledigt mit diesem Commit; Nutzende informieren: Maintainer |
| Private Vulnerability Reporting aktivieren | OPS-01 | 0,05 | Maintainer (GitHub-Einstellung) |

## Innerhalb von 7 Tagen

| Maßnahme | Befund | Aufwand |
|---|---|---|
| Demo-Workbook-Namen bestätigen oder durch eindeutig fiktive Platzhalter ersetzen | PRIV-04 | 0,1 |
| Benutzerhandbuch-PDF neu erzeugen | DOC-01 | 0,25 |
| Optional: GitHub Security Advisory für v2.4.1 → v2.4.2 veröffentlichen (Transparenz für Nutzende älterer Downloads) | SEC-XSS-01 | 0,25 |

## Innerhalb von 30 Tagen

| Maßnahme | Befund | Aufwand |
|---|---|---|
| CI-Workflow: `node --check` auf das Inline-Skript, Startup- und Sicherheits-Regression; Branch-Protection `main` | OPS-02 | 0,5–1 |
| Releases mit `SHA256SUMS` und minimalem SBOM; Playwright-Version pinnen | SUP-01, SUP-02 | 0,75 |
| Selbsttest bzw. Lint, der alle Inline-Handler-Templates auf `safeJsString()` für variable Argumente prüft (Zwischenschritt zu SEC-INL-01) | SEC-INL-01 | 1 |

## Innerhalb von 90 Tagen

| Maßnahme | Befund | Aufwand |
|---|---|---|
| Umstellung der Inline-Handler auf Event-Delegation (`data-action`), danach CSP ohne `'unsafe-inline'` (Skript-Hash) | SEC-INL-01 | 6–10 |
| Manuelle Logo-URL: `http:` nicht mehr zulassen, Hinweis auf Upload | SEC-URL-01 | 0,25 |
| Dynamische Prüfung in Firefox und Safari (CSP, Storage, Datei-Import) | Testlücke | 0,5 |

## Strategisch

| Maßnahme | Befund | Aufwand |
|---|---|---|
| Optionaler verschlüsselter Speichermodus (Passwort je Sitzung, Sperre bei Inaktivität) | PRIV-03 | 5–8 |
| Modularer Quellcode mit reproduzierbarem Ein-Datei-Build (bessere Prüfbarkeit) | ARCH | 3–5 |
| Integritätsnachweis für Exporte (z. B. HMAC mit Passwort für unverschlüsselte Exporte) | T-09 | 2–3 |

**Summe offener Arbeit:** ca. 1 PT kurzfristig und 8–12 PT mittelfristig. Dazu kommen 10–16 PT optional bzw. strategisch.
