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
| `node test/static/checks.mjs` | S-01…S-10: CSP-Hashes/-Richtlinie (u. a. `img-src data:`, `style-src-elem` per Hash), keine Inline-Handler (auch ohne Anführungszeichen), keine dynamische Code-Erzeugung, erlaubte Speicherpfade, Syntax, Versionskonsistenz, LF-Zeilenenden, keine externen Ressourcen, Handbuch-PDF aktuell |
| `node test/regression-chrome-startup.mjs` | realer Programmstart mit 6 Speicherzuständen (leer, Altbestand, zu neu, beschädigt …), inkl. Tresor-Einrichtung/Migration und Neustart aus dem verschlüsselten Bestand; Konsolenfehler zählen als Fehlschlag |
| `node test/e2e/suite.mjs --browser chromium [--legacy …]` | 40 Szenarien T-01…T-40 (Verschlüsselung, Migration, Manipulation, Sperre, Tabs, CSP, Fuzzing, Funktionsdurchlauf, Export/Import, Offline; ab T-26 die Nachtests des unabhängigen Reviews: gefälschte Speicherzustände einer Fremddatei, Ladewege, Schlüsselrotation, Löschungen, Migrations-Wettlauf, Speicherfehler beim Sperren, Overlays, Doppelklick, Signale, Dateiverknüpfung, Altversion-Flut, Style-CSP; T-38–T-40 aus dem zweiten Prüfdurchlauf: zurückgespielter Umstellungszustand, gelöschter Zustandseintrag, Entsperren während Passwortwechsel) |
| `xvfb-run -a node test/e2e/suite.mjs --browser webkitgtk` | die 28 browserunabhängigen Szenarien in WebKitGTK (WebKit-Engine, **nicht** Safari); Mehr-Tab- und Netzwerkzähl-Szenarien nur in Chromium |
| `node test/regression-security.mjs` | Sicherheitsauswahl der Suite (T-03, T-04, T-07, T-12–T-15, T-19, T-21, T-22, T-26–T-29, T-34, T-37, T-38–T-40) |
| `node tools/build/csp.mjs --check` | CSP-Hash passt zum Skript |
| `node tools/release/build-release.mjs --verify` | Release reproduzierbar bauen und prüfen (ohne Veröffentlichung) |
| Strg+Alt+T in der Anwendung | integrierte Selbstprüfung (142 Tests, synthetische Daten) |

Die Testmatrix mit Zuordnung zu den Anforderungen steht in
`audit/16_TEST_COVERAGE_MATRIX.md`. Alle Tests verwenden ausschließlich
synthetische Daten; externe Anfragen werden im Chromium-Treiber lokal
beantwortet und gezählt.

## Nach jeder Änderung am Anwendungsskript

```sh
node tools/build/csp.mjs --write   # neue Hashes für <script> und <style> in die CSP schreiben
```

Ohne diesen Schritt startet die Anwendung nicht (bzw. ohne Gestaltung), weil
die Sicherheitsrichtlinie das veränderte Skript oder Stylesheet blockiert.
CI-Prüfung S-01 schlägt dann fehl.

## Bekannte Grenzen der Tests

- T-16 klickt alle Bedienelemente in `#app`; Dialoge und Overlays werden
  durch gezielte Szenarien (T-27, T-32) und den Crawler der Entwicklung
  abgedeckt, nicht durch T-16.
- Viele Szenarien rufen Anwendungsfunktionen (`App.*`) direkt auf, statt
  echte Klicks auszulösen; die zentrale Ereignisbehandlung ist durch T-16 und
  die Selbsttests abgedeckt.
- Einige Szenarien nutzen feste Wartezeiten (z. B. für die
  Schlüsselableitung). Auf sehr langsamen Runnern kann das zu Fehlschlägen
  führen, nicht zu falschen Erfolgen.
- Dateidialoge (File System Access API) sind headless nicht bedienbar; die
  Verknüpfung wird mit einem Ersatz-Handle geprüft (T-35).
