# 23 — Browserkompatibilität und erweiterte Regression (AP5)

## Testumgebungen

| Umgebung | Art | Version | Verfügbarkeit |
|---|---|---|---|
| Chromium (Playwright) | echte Chromium-Engine (Chrome, Edge und Brave basieren darauf) | Chromium Build 1243 aus Playwright 1.63.0 | vorinstalliert, **getestet** |
| Microsoft Edge | Chromium-basiert | – | **nicht verfügbar** in der Linux-Umgebung; Verhalten über die Chromium-Engine abgedeckt, Edge-spezifische Richtlinien (z. B. Unternehmens-GPOs) nicht geprüft |
| WebKitGTK (MiniBrowser über WebKitWebDriver) | **WebKit-Testumgebung**: die Engine, die auch Safari nutzt, aber eine andere Portierung (GTK statt Cocoa) | WebKitGTK 2.52.6 | per apt installiert, **getestet** |
| Safari (macOS/iOS) | echter Safari | – | **nicht verfügbar** (kein macOS); WebKitGTK ist kein Ersatz für einen Safari-Test |
| Firefox | Gecko | – | **nicht verfügbar**: Playwright-Download (`cdn.playwright.dev`) und Mozilla-Paketquelle von der Netzwerkrichtlinie blockiert (HTTP 403), Ubuntu liefert Firefox nur als Snap |

## Ergebnisse

| Prüfung | Chromium | WebKitGTK |
|---|---|---|
| T-01 bis T-17 (Start, Einrichtung, Persistenz, kein Klartext, fremde Datei, falsches Passwort, Passwortwechsel, Manipulation, Migration, Abbruch, Auto-Sperre, Speicherfehler, Bereinigung, Snapshot/Logo, Fuzzing, CSP, Funktionsdurchlauf, Selbsttest) | 17/17 PASS | 17/17 PASS |
| T-18 bis T-25 (Dateidialog, Tabs, Browser-Neustart, Offline, Export/Download, fehlerhafter Download, Logo, echte Altversion) | 8/8 PASS | nicht anwendbar¹ |
| T-26 bis T-37 (Nachtests des Reviews: gefälschter Speicherzustand, Ladewege, Schlüsselrotation, Löschungen, Migrations-Wettlauf, Speicherfehler beim Sperren, Overlays, Doppelklick, Dateiverknüpfung, Style-CSP) | 12/12 PASS | 10/10 PASS (T-34, T-36: nicht anwendbar¹, Mehr-Tab) |
| T-38 bis T-40 (zweiter Prüfdurchlauf: zurückgespielter Umstellungszustand, gelöschter Zustandseintrag, Entsperren während Passwortwechsel) | 3/3 PASS | 2/2 PASS (T-40: nicht anwendbar¹, Mehr-Tab) |
| Start-Regression (6 Speicherzustände, je mit Neustart aus verschlüsseltem Bestand) | 6/6 PASS | – |
| Integrierte Selbstprüfung | 142/142 | 142/142 |

¹ WebDriver-Grenzen des eigenen Clients (keine Download-, Dateiauswahl- und
Mehrtab-Steuerung implementiert). Diese Abläufe sind browserunabhängig
programmiert und in Chromium geprüft.

## Geprüfte Szenarien nach Auftrag

| Szenario | Nachweis |
|---|---|
| Lokales Öffnen (`file://`) | alle Tests |
| Offline-Funktionalität | T-21 (0 Netzzugriffe über einen vollständigen Ablauf), CSP `connect-src 'none'` |
| Dateidialoge | T-18 und T-22: Dateiauswahl über das echte `<input type=file>` mit dem `filechooser`-Ereignis (Chromium). **„Datei öffnen/Speichern unter“ der File System Access API ist nicht automatisierbar** (nativer Betriebssystemdialog, headless nicht bedienbar) und bleibt nur statisch geprüft |
| Import bestehender Dateien | T-18 (Schema 1), T-08 (v2.4.2-Speicher), T-25 (echte v2.4.2) |
| Export/Download | T-22 (Dateiname, Inhalt, CSV, verschlüsselter Export → Import) |
| Verschlüsselte Speicherung, Entsperren, Passwortwechsel | T-02, T-03, T-05, T-06 |
| Migration | T-08, T-09, T-25, Start-Regression |
| Bereinigung | T-12, T-19 |
| Versionswiederherstellung | T-13 |
| Logo-Handling | T-13, T-24 |
| CSP-Durchsetzung | T-15 |
| Mehrere Tabs | T-19 |
| Fehlgeschlagener Download | T-23 (abgebrochener Download, Warnung, nichts gelöscht). Eine Web-Anwendung kann den Erfolg eines Downloads nicht feststellen; darauf weist der Dialog hin. |
| Browser-Neustart | T-20 (persistentes Profil) |

## Prüfgrenzen

1. Firefox und echter Safari sind ungetestet. Die Anwendung nutzt nur
   standardisierte APIs, die laut Spezifikation von allen Engines unterstützt
   werden:
   - Web Crypto mit AES-GCM und PBKDF2;
   - `CompressionStream` mit Rückfall auf unkomprimiert;
   - Meta-CSP mit Hash-Quellen;
   - `storage`-Ereignis.

   Das Risiko liegt vor allem bei Unterschieden im `file://`-Ursprung, etwa
   ob localStorage bei `file://` geteilt oder pro Datei isoliert wird. **Vor
   der finalen Freigabe** sollte ein manueller Rauchtest in Firefox und
   Safari erfolgen. Die Checkliste steht in 27.
2. Edge ist nicht separat getestet (Chromium-Engine).
3. Die File System Access API (verknüpfte Datei) ist nicht automatisiert
   getestet.
4. In WebKitGTK sammelt der Treiber keine Konsolenfehler. T-16 prüft dort
   Fehler in der Seite selbst (`window.onerror`, `console.error`).

## Änderung der Prüfumgebung zur Schließung der Lücke

Mit Netzwerkfreigabe für `cdn.playwright.dev` und
`playwright.download.prss.microsoft.com` können die Playwright-Browser
Firefox und WebKit installiert werden (`npx playwright install firefox
webkit`). Die Suite ließe sich dann um zwei Treiber erweitern. In der CI
(GitHub-Runner) ist das ohne Weiteres möglich. Den Firefox-Job habe ich
bewusst noch nicht ergänzt, weil er lokal nicht verifizierbar war; das ist
eine Empfehlung in 27.
