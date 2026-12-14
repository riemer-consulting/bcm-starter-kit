# 24 — CI/CD und automatisierte Qualitätssicherung (AP3)

## Pipeline `.github/workflows/ci.yml`

| Job | Inhalt | Laufzeit (lokal gemessen) |
|---|---|---|
| `statisch` | Node-Version, `test/static/checks.mjs` (S-01 bis S-10), `tools/release/build-release.mjs --verify` (zweifacher Build, Reproduzierbarkeit, Prüfsummen, Inhaltsprüfung) | < 30 s |
| `chromium` | Altversion v2.4.2 per `git show` bereitstellen, `npm ci --ignore-scripts`, Playwright-Chromium installieren, Start-Regression, E2E-Suite `--strict --legacy` (T-01 bis T-37) | ca. 2–3 min |
| `webkitgtk` | `webkit2gtk-driver` und `xvfb` aus Ubuntu-Paketen, E2E-Suite `--strict` (26 browserunabhängige Szenarien) | ca. 2–3 min |

Abdeckung der geforderten Prüfungen:

| Prüfung | Abdeckung |
|---|---|
| Integrierte Selbsttests | T-17 |
| Start-Regression | eigener Schritt |
| Security-Regression | T-03, T-04, T-07, T-12 bis T-15, T-19, T-21, T-22 |
| Verschlüsselung | T-02, T-03, T-05, T-06, T-07 |
| Migration | T-08, T-09, T-25 |
| CSP | S-01, S-02, T-15 |
| Inline-Handler | S-03, T-14, T-16 |
| Datenschutz | T-03, T-04, T-12, T-13, T-21 |
| Import/Export | T-18, T-22, T-23 |
| Tab-übergreifende Datenhaltung | T-19 |
| Versions-Snapshots | T-03, T-13 |
| Funktionale Browsertests | T-16 |
| Release-Artefakte | `build-release --verify` |
| Abhängigkeits- und Lizenzprüfung | Laufzeit: keine Abhängigkeiten (S-09, SBOM). Testwerkzeug: Playwright 1.63.0, Apache-2.0, gepinnt mit Integritäts-Hash im Lockfile |

## Absicherung der Pipeline

| Anforderung | Umsetzung |
|---|---|
| Minimale Rechte | `permissions: contents: read` auf Workflow-Ebene; kein Job erweitert die Rechte |
| Actions per Commit-SHA fixieren | **Es werden keine Fremd-Actions verwendet.** Checkout per `git fetch` ohne Token (öffentliches Repository), Node aus dem Runner-Image. Damit gibt es keine Lieferkette über Actions. |
| Testwerkzeuge fixieren | `test/package.json` mit exakter Version, `test/package-lock.json` mit `integrity`-Hashes, `npm ci --ignore-scripts` (keine Install-Skripte) |
| Lockfiles | ja (`test/package-lock.json`) |
| Kein Zugriff auf Secrets | keine `secrets.*`-Referenzen; der Checkout ist anonym |
| Keine Testdaten veröffentlichen | keine Artefakt-Uploads; Testdaten sind synthetisch und werden in temporären Verzeichnissen erzeugt |
| Keine sensiblen Inhalte in Logs | Tests geben nur Prüfergebnisse aus; Passwörter sind synthetische Testwerte |
| Keine echten Kundendaten | nur Demo-Workbook (fiktiv) und `SYNTH-`-Marker |
| Test und Release trennen | CI baut und prüft Release-Artefakte, veröffentlicht aber **nicht**. Die Veröffentlichung ist ein manueller Schritt (`docs/release-process.md`). Ein Release-Workflow existiert bewusst nicht. |
| Fehler nie als Erfolg | Jeder Schritt mit Exit-Code ≠ 0 lässt den Job fehlschlagen; `--strict` macht übersprungene Tests (z. B. ohne Altversion) zum Fehler; `test/run-all.mjs` meldet nicht ausgeführte Schritte als nicht bestanden |
| Gleichzeitigkeit | `concurrency` je Ref, ältere Läufe werden abgebrochen |

## Lokale Reproduktion

`node test/run-all.mjs --legacy <v2.4.2-html>` führt dieselben Befehle aus
wie die CI (siehe `test/README.md`). Lokal belegt sind am 14.12.2026:
- S-01 bis S-10;
- Start-Regression;
- T-01 bis T-37 in Chromium (37), 26 Szenarien in WebKitGTK;
- Release-Verifikation.

Die Ergebnisse stehen in `27`.

## Offene Nachweise

- **Eine tatsächliche GitHub-Ausführung steht aus.** Sie ist erst nach einem
  Push möglich, und der Push ist laut Auftrag freigabepflichtig. Mögliche
  Unterschiede zur lokalen Ausführung:
  - `npx playwright install --with-deps` lädt Browser und Systempakete;
  - die WebKitGTK-Version auf `ubuntu-24.04` kann abweichen;
  - Checkout über den PR-Merge-SHA.
- Branch-Schutz (Pflicht-Checks vor dem Merge) ist eine Repository-Einstellung.
  Die Anleitung steht in [`ANLEITUNG_REPOSITORY_EINSTELLUNGEN.md`](ANLEITUNG_REPOSITORY_EINSTELLUNGEN.md).
