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

__GATES__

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

__EMPFEHLUNG__
