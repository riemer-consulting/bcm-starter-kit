# 27 — Release Candidate v2.5.0-rc1

**Status:** lokal vorbereiteter Release Candidate, **nicht veröffentlicht**.
**Branch:** `release/v2.5.0-rc` (nur lokal). **Tag:** `v2.5.0-rc1` (nur lokal).
**Commit:** siehe Abschnitt 2 (`release-manifest.json`, Feld `source.commit`).

Es wurde nichts gepusht, nichts nach `main` gemergt, kein Release und kein
Tag veröffentlicht, keine Repository-Einstellung verändert und kein
bestehendes Artefakt ersetzt (Abschnitt 16 des Auftrags).

## 1. Abschließende Regression

__REGRESSION__

## 2. Release-Artefakte

__ARTEFAKTE__

## 3. Freigabe-Gates (Abschnitt 14 des Auftrags)

| Gate | Kriterium | Status | Nachweis |
|---|---|---|---|
| G-01 | Keine offenen P0-, P1- oder P2-Befunde | **erfüllt** | 11, 12, 26 (zwei Prüfrunden, alle P0–P2 behoben) |
| G-02 | Keine Inline-Handler; CSP ohne `'unsafe-inline'`/`'unsafe-eval'` in `script-src` | **erfüllt** | S-01–S-03, T-15, T-37, 22 |
| G-03 | Keine sensiblen Daten im Klartext im Browserspeicher; Fremddatei kann nicht lesen | **erfüllt** | T-03, T-04, T-26, 19 |
| G-04 | Manipulation, Vertauschung und Löschung werden erkannt bzw. gemeldet; Rückspiel als Restrisiko dokumentiert | **erfüllt** (mit dokumentierter Grenze) | T-07, T-29, T-38, T-39, 19 |
| G-05 | Kontrollierte Migration ohne Datenverlust, Abbruch nie als Erfolg | **erfüllt** | T-08, T-09, T-25, T-30, T-38 |
| G-06 | Sperre, automatische Sperre, Passwortwechsel mit Rotation, „Passwort vergessen“ ohne Hintertür | **erfüllt** | T-05, T-06, T-10, T-28, T-31, T-32, T-35, T-40 |
| G-07 | Funktionsgleichheit gegenüber 2.4.2 (außer dokumentierter Änderung Logo-URL) | **erfüllt** | T-16, R-07, Selbsttests |
| G-08 | Automatisierte Tests grün: Chromium, WebKitGTK, statisch, Startup, Selbsttests | **erfüllt** (lokal) | Abschnitt 1 |
| G-09 | CI-Workflow auf GitHub grün | **offen** (F-1) | erfordert Push-Freigabe |
| G-10 | Firefox und Safari geprüft | **offen** (F-5) | Checkliste Abschnitt 4 |
| G-11 | Reproduzierbare Artefakte mit `SHA256SUMS`, Manifest, SBOM, Inhaltsprüfung, Lizenzdateien | **erfüllt** | Abschnitt 2, 25 |
| G-12 | Signatur der Artefakte | **offen** (F-4) | Werkzeug vorhanden, Schlüssel nicht veröffentlicht |
| G-13 | Dokumentation vollständig und aktuell, PDF neu erzeugt und geprüft | **erfüllt** | S-07, S-10, CHANGELOG, Handbuch 33/34, PDF 92 Seiten |
| G-14 | Unabhängiger Review mit dokumentiertem Unabhängigkeitsgrad | **erfüllt** (Unabhängigkeit mittel) | 26 |
| G-15 | Meldeweg für Sicherheitslücken aktiv | **offen** (F-3) | Repository-Einstellung |
| G-16 | Keine Veröffentlichung ohne Freigabe | **eingehalten** | kein Push, kein Tag-Push, kein Release, keine Einstellungsänderung |

**Ergebnis:** 12 Gates erfüllt, 4 offen (G-09, G-10, G-12, G-15). Alle
offenen Gates sind organisatorisch und können nur durch den Maintainer
geschlossen werden; keines erfordert eine weitere Codeänderung nach
heutigem Kenntnisstand.

## 4. Manuelle Prüfung in Firefox und Safari (vor Veröffentlichung)

Firefox und echtes Safari ließen sich in der Prüfumgebung nicht installieren
(Downloads durch die Netzwerkrichtlinie gesperrt, siehe 23). Die
WebKit-Engine ist über WebKitGTK automatisiert geprüft; das ist **nicht**
dasselbe wie Safari (andere Speicher- und Dateirichtlinien, andere
`file://`-Behandlung). Vor einer Veröffentlichung bitte je Browser einmal
durchgehen, ausschließlich mit synthetischen Daten (z. B.
`examples/demo-workbook.json`):

| Nr. | Schritt | Erwartung | Firefox | Safari |
|---|---|---|---|---|
| M-01 | `bcm-starter-kit.html` per Doppelklick öffnen | Lizenzhinweis, danach „Datenschutz einrichten“; kein weißer Bildschirm | ☐ | ☐ |
| M-02 | Passwort mit 8 Zeichen, dann mit abweichender Wiederholung | jeweils abgelehnt mit Hinweis | ☐ | ☐ |
| M-03 | gültiges Passwort, einrichten, Demo-Workbook importieren | 6 Prozesse sichtbar | ☐ | ☐ |
| M-04 | Seite neu laden | „Gesperrt“; Entsperren zeigt die Daten | ☐ | ☐ |
| M-05 | dreimal falsches Passwort | Hinweis, danach Wartezeit | ☐ | ☐ |
| M-06 | „Sperren“ oben rechts | Sperrbildschirm, keine Daten sichtbar | ☐ | ☐ |
| M-07 | Einstellungen → Passwort ändern, neu laden, mit neuem Passwort entsperren | Daten vorhanden | ☐ | ☐ |
| M-08 | Export (unverschlüsselt) und verschlüsselter Export | Dateiname `_UNVERSCHLUESSELT` bzw. verschlüsselte Datei; Import des verschlüsselten Exports gelingt | ☐ | ☐ |
| M-09 | PDF erzeugen (Druckdialog) | Druckvorschau mit Inhalt | ☐ | ☐ |
| M-10 | Strg+Alt+T (Safari: ctrl+alt+T) | Selbstprüfung: alle Tests bestanden | ☐ | ☐ |
| M-11 | Entwicklerwerkzeuge → Konsole während M-01 bis M-10 | keine CSP-Verletzung außer den absichtlichen der Selbstprüfung | ☐ | ☐ |
| M-12 | Entwicklerwerkzeuge → Speicher (localStorage) | nur `bcm_vault_v1`, `bcm_enc_*`, Lizenzflag, ggf. Platzhalter `bcm_workbook_v1`; kein Klartext | ☐ | ☐ |
| M-13 | „Für Weitergabe bereinigen → Nur bereinigen“ | danach „Datenschutz einrichten“, Speicher leer | ☐ | ☐ |

Bekannte Besonderheiten:
- **Firefox** behandelt `file://`-Ursprünge seit Version 68 strenger als
  Chromium (Ursprung je Datei statt gemeinsam). Ob und wie das den
  localStorage betrifft, wurde hier **nicht** geprüft. Folge wäre: ein
  Verschieben oder Umbenennen der Datei führt zu einem „leeren“ Start (die
  Daten liegen beim alten Pfad), die Fremddatei-Szenarien (T-04, T-26) wären
  dort weniger kritisch. Bitte bei M-04 zusätzlich prüfen, ob die Daten nach
  dem Verschieben der Datei noch erscheinen.
- **Safari** kann lokale Dateien in einem eingeschränkten Speichermodus
  öffnen; erscheint „Browserspeicher nicht verfügbar“, ist das erwartete
  Verhalten (keine unsichere Ersatzspeicherung).
- Die Dateiverknüpfung (File System Access API) gibt es nur in
  Chromium-Browsern; Firefox und Safari nutzen Import/Export.

## 5. Offene Freigabeschritte (nur durch den Maintainer)

| Nr. | Schritt | Warum nicht erledigt |
|---|---|---|
| F-1 | Branch `release/v2.5.0-rc` pushen; CI-Lauf auf GitHub abwarten (alle drei Jobs grün) | Push nur mit ausdrücklicher Freigabe (Abschnitt 16). Der abschließende Nachweis „CI auf GitHub grün“ benötigt zwingend den Push. |
| F-2 | Pull Request nach `main`, Review, Merge | Merge nur mit Freigabe |
| F-3 | Private Vulnerability Reporting aktivieren, Branch-Schutz einrichten | Repository-Einstellung, Anleitung: `ANLEITUNG_REPOSITORY_EINSTELLUNGEN.md` |
| F-4 | Signaturschlüssel veröffentlichen und RC/Release mit `--sign` signieren | Schlüssel des Maintainers erforderlich |
| F-5 | Manuelle Prüfung Firefox/Safari (Abschnitt 4) | Browser in der Prüfumgebung nicht verfügbar |
| F-6 | Tag `v2.5.0` setzen und veröffentlichen, GitHub-Release mit allen Artefakten, `SHA256SUMS` in die Release-Notizen | Veröffentlichung nur mit Freigabe |
| F-7 | Optional: externer menschlicher Sicherheitsreview (Unabhängigkeit „mittel“, siehe 26) | Beauftragung |

## 6. Empfehlung

**CONDITIONAL GO für v2.5.0.** Technisch ist der Release Candidate nach
zwei unabhängigen Prüfrunden und vollständiger Regression ohne offene P0–P2
freigabefähig. Vor der Veröffentlichung müssen erfüllt sein:

1. **F-1:** Branch pushen und CI auf GitHub grün (G-09). Ohne diesen Schritt
   ist nicht nachgewiesen, dass der Workflow auf den GitHub-Runnern wie lokal
   läuft.
2. **F-3:** Private Vulnerability Reporting aktivieren (G-15), weil
   `SECURITY.md` auf diesen Meldeweg verweist.
3. **F-5:** Checkliste Firefox und Safari (G-10).

Empfohlen, aber keine Bedingung: F-4 (Signatur) und F-7 (externer
menschlicher Review). Für Einsätze mit hohem Schutzbedarf sollte F-7 vor
der Freigabe erfolgen, weil beide Prüfrunden Schwächen in der Tresorlogik
gefunden haben und die Prüfer nicht organisatorisch unabhängig waren.

**Hinweis für die einsetzende Organisation:** Diese Unterlagen sind eine
technische Bewertung. Sie ersetzen keine datenschutzrechtliche Prüfung. Die
Einordnung (z. B. Verarbeitung personenbezogener Kontaktdaten in
BCM-Workbooks) sollte mit den zuständigen Fachstellen abgestimmt werden.
