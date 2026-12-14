# Tests und Prüfwerkzeuge

Die Anwendung selbst (`bcm-starter-kit.html`) hat **keine** Abhängigkeiten.
Die Werkzeuge in diesem Ordner dienen nur der Qualitätssicherung und sind
**nicht** Teil des Release-Pakets.

## Einmalig einrichten

```sh
cd test
npm ci --ignore-scripts            # installiert exakt die Versionen aus package-lock.json (Playwright 1.63.0)
npx playwright install chromium    # Browser für die Chromium-Tests
# optional für WebKit-Tests (Linux):
sudo apt-get install webkit2gtk-driver xvfb
```

## Alles prüfen (identisch mit der CI)

```sh
# aus dem Repository-Wurzelverzeichnis
git show 0d1629f:bcm-starter-kit.html > /tmp/legacy-v2.4.2.html   # Altversion für den Migrationstest T-25
node test/run-all.mjs --legacy /tmp/legacy-v2.4.2.html
```

Ein Schritt, der nicht ausgeführt werden kann, zählt als **nicht bestanden**.
Ein unvollständiger Lauf ist nie eine gültige Release-Validierung.

## Einzelne Prüfungen

| Befehl | Inhalt |
|---|---|
| `node test/static/checks.mjs` | S-01…S-09: CSP-Hash/-Richtlinie, keine Inline-Handler, keine dynamische Code-Erzeugung, erlaubte Speicherpfade, Syntax, Versionskonsistenz, LF-Zeilenenden, keine externen Ressourcen |
| `node test/regression-chrome-startup.mjs` | realer Programmstart mit 6 Speicherzuständen (leer, Altbestand, zu neu, beschädigt …), inkl. Tresor-Einrichtung/Migration |
| `node test/e2e/suite.mjs --browser chromium [--legacy …]` | 25 Szenarien T-01…T-25 (Verschlüsselung, Migration, Manipulation, Sperre, Tabs, CSP, Fuzzing, Funktionsdurchlauf, Export/Import, Offline …) |
| `xvfb-run -a node test/e2e/suite.mjs --browser webkitgtk` | dieselben browserunabhängigen Szenarien in WebKitGTK (WebKit-Engine, **nicht** Safari) |
| `node test/regression-security.mjs` | Sicherheitsauswahl der Suite (T-03, T-04, T-07, T-12–T-15, T-19, T-21, T-22) |
| `node tools/build/csp.mjs --check` | CSP-Hash passt zum Skript |
| `node tools/release/build-release.mjs --verify` | Release reproduzierbar bauen und prüfen (ohne Veröffentlichung) |
| Strg+Alt+T in der Anwendung | integrierte Selbstprüfung (140 Tests, synthetische Daten) |

Die Testmatrix mit Zuordnung zu den Anforderungen steht in
`audit/16_TEST_COVERAGE_MATRIX.md`. Alle Tests verwenden ausschließlich
synthetische Daten; externe Anfragen werden im Chromium-Treiber lokal
beantwortet und gezählt.

## Nach jeder Änderung am Anwendungsskript

```sh
node tools/build/csp.mjs --write   # neuen Skript-Hash in die CSP schreiben
```

Ohne diesen Schritt startet die Anwendung nicht, weil die Sicherheitsrichtlinie
das veränderte Skript blockiert. CI-Prüfung S-01 schlägt dann fehl.
