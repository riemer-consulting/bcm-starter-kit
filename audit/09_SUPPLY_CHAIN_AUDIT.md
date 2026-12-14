# 09 — Supply-Chain-Audit (OPS-01, SBOM, SLSA)

| Prüfpunkt | Ergebnis |
|---|---|
| Laufzeitabhängigkeiten | **keine**: keine externen Skripte, Stylesheets oder Fonts; alle Bilder als `data:`-URI eingebettet. PASSED |
| Laden fremder Ressourcen zur Laufzeit | nur eine manuell eingetragene Logo-URL (SEC-URL-01); Importe seit 2.4.2 ausgeschlossen |
| Testabhängigkeiten | Playwright, nicht im Repo und ungepinnt (`npm install --no-save playwright`) → SUP-02 |
| SBOM | nicht vorhanden. Bei null Laufzeitkomponenten trivial, für CRA- und Beschaffungsprozesse aber als Nachweis nützlich → SUP-02 |
| Build | kein Build-Schritt; die ausgelieferte Datei ist der Quelltext. Reproduzierbarkeit damit trivial gegeben. |
| Integrität der Auslieferung | Download als ZIP von `main`; keine Prüfsummen oder Signatur → SUP-01 |
| Provenienz | Commit-Signaturen nicht geprüft (NOT TESTED). Commit-Autor ist ein Automatisierungskonto. Keine SLSA-Provenance; SLSA-Level faktisch 0. |
| CI | keine → OPS-02 |
| Geheimnisse | keine (Arbeitsbaum und Historie) |
| Lizenz | Apache-2.0 mit NOTICE; keine Fremdkomponenten mit abweichender Lizenz eingebettet (Logos sind eigene). PASSED |
| Meldeweg für Schwachstellen | SECURITY.md vorhanden; GitHub Private Vulnerability Reporting deaktiviert → OPS-01 |
| `tabletop-regie` (gleiches Repo) | npm-Abhängigkeiten mit Lockfile, in QA-Zyklen geprüft; nicht Gegenstand dieses Audits |

## Empfehlung (zusammen ca. 1,5 PT)

1. Private Vulnerability Reporting aktivieren.
2. Je Version ein GitHub-Release anlegen, mit `bcm-starter-kit.html`, `SHA256SUMS` und einem minimalen CycloneDX-SBOM.
3. CI-Workflow für Syntaxprüfung, Startup-Regression und Sicherheits-Regression; Playwright-Version pinnen.
4. Branch-Protection für `main`: Review und grüne CI verpflichtend.

