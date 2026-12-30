# Technische Abnahme – Stadt Dünnwerder

**Status:** technisch geprüfter Entwurf für einen moderierten Pilot; keine fachpraktische oder rechtliche Freigabe. Alle Tests mit lokal isolierten Daten, synthetischen Testadressen und lokalem Mailfänger (keine externen Mails). Branch feature/tabletop-verwaltung, Basis 7cfb588f67433c174a06f78a1d5dc99290c9086f.

| Prüfung | Ergebnis | Nachweis |
|---|---|---|
| npm run pruefen, 2.000 Simulationen/Szenario | Verwaltung 0 Fehler/0 Hinweise; NordTech 0/0; Waterkant 0 Fehler, 10 Bestandshinweise | testberichte/validierung.txt |
| Varianten | 25 Dauer-/Schwerpunkte, 32 Entscheidungskombinationen ohne automatische Befunde | varianten.md |
| Server-Integration mit unabhängigem Orakel | 57/57 | testberichte/integration.json |
| Lauftest inkl. SMTP, Fallbacks, Pause, Neustart, Entscheidung, Fehlermedien, Protokoll | 20/20 nach Wiederholung; erster Lauf 18/19 (staler HTTP-Keepalive nach synchronem Validator) | testberichte/lauf.json |
| Browser-Bühnenprüfung | 8/8; 31 Zustände, 6 Abschlussbilder; keine JS-Fehler, echte Chromium-Binary aus npm-Paket @sparticuz/chromium | testberichte/buehne/ergebnis.json und Screenshots |
| Setup | echtes Browser-Dropdown: NordTech, Waterkant, Verwaltung | testberichte/setup-drittes-szenario.png, verwaltung-zusatzqa.json |
| Neue Haushaltslogik | 32/32 unabhängige Summen, Ansicht ohne Gewinn-/Umsatzkennzahl | testberichte/verwaltung-zusatzqa.json |
| Bestandsregression | NordTech 41/41, Waterkant 57/57 Integrationsläufe; Dateien byteidentisch, finale-Berechnung und Ansichten 16/16 + 32/32 exakt wie Basis | testberichte/delta-nordtech.json, delta-waterkant.json, verwaltung-zusatzqa.json |
| Medien | 36 Verweise vollständig, 0 fehlen, 0 ungenutzt; 32 schematische Übungsillustrationen inkl. Ruhebild, 2 synthetische Töne (Telefon mehrfach referenziert) | medien.md |
| Fach-/Logik-Review | Zwei KI-Prüfrunden mit getrennten Instanzen; wesentliche Befunde nachgeprüft | fachpruefung.md |

## Reproduzieren

```sh
npm ci
npm run pruefen
node tools/varianten.js data/scenario.verwaltung.json docs/verwaltung/varianten.md
node tools/qa/integration.js scenario.verwaltung.json docs/verwaltung/testberichte/integration.json
node tools/tests/lauf.js scenario.verwaltung.json docs/verwaltung/testberichte/lauf.json
# Playwright und passende Chromium-Installation vorhalten:
node tools/tests/buehne.js scenario.verwaltung.json docs/verwaltung/testberichte/buehne
node tools/qa/verwaltung.js docs/verwaltung/testberichte
```

Der vollständige historische Gesamtlauf `tools/qa/abnahme.js` (alle Altfälle einschließlich Replay, Negativtests und Browser-E2E) wurde nicht erneut ausgeführt und der bestehende historische Review-Status nicht überschrieben. Die Zusatzprüfung ist ein eigener, dokumentierter Delta-Abnahmelauf. Die synthetischen schematischen Illustrationen sind keine fotorealistischen Szenen. Vor realem Pilot: Fachfragen aus fachpruefung.md, Besetzung prüfen, separate Moderationsgeneralprobe mit menschlichem Team, Übungs- und Mailumgebung freigeben. Der Name wurde per Webrecherche geprüft, nicht durch vollständige Registerabfrage.

Bei individuellen Kurzbesetzungen mit Fallback kann eine Rolle eine umgeleitete statt originär adressierte Karte bekommen. Die 25 empfohlenen Besetzungen sind originär vollständig; eine manuelle Abweichung ist vor Spielbeginn zu prüfen.
