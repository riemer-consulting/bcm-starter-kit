# 00 — Executive Summary: Security- und Privacy-Audit BCM Starter Kit

> **Aktueller Stand: v2.5.0 Release Candidate 1** (Abschnitt A). Der
> ursprüngliche Bericht zu v2.4.1/v2.4.2 folgt unverändert ab Abschnitt B.

## A. Management Summary v2.5.0 — Security & Privacy Hardened Release (RC1)

**Ausgangssituation.** v2.4.2 (CONDITIONAL GO, Health Score 76) speicherte
alle BCM-Daten im Klartext im Browser. In Chromium teilen sich alle lokal
geöffneten HTML-Dateien diesen Speicher; jede andere Datei konnte die Daten
lesen. Die Sicherheitsrichtlinie musste wegen rund 260 Inline-Handlern
`'unsafe-inline'` erlauben. Es gab keine CI, keine Prüfsummen und kein SBOM.

**Wesentliche Änderungen.**
- Keine Inline-Handler mehr; strikte CSP nur mit Hashes (Skript und
  Stylesheet), keine Netzabrufe, auch keine Bilder.
- Verschlüsselte Speicherung (AES-256-GCM, PBKDF2-SHA-256 mit 600.000 Runden,
  Datenschlüssel nur im Arbeitsspeicher) mit Einrichtung, Entsperren,
  Sperren in allen Tabs, automatischer Sperre, Passwortwechsel mit
  Schlüsselrotation und „Passwort vergessen“ ohne Hintertür.
- Kontrollierte Migration aus 2.4.x: verschlüsseln, prüfen, erst dann
  Klartext löschen; abbruchsicher; nie Fehler als Erfolg.
- CI-Workflow (Chromium und WebKitGTK), reproduzierbares Release mit
  `SHA256SUMS`, Manifest, SBOM und Inhaltsprüfung; optionale Signatur.
- Handbuch-Kapitel 33/34, Migrationsanleitung, Audit-Unterlagen 18–27.

**Behobene Risiken.** PRIV-03 (Klartext im Browser), SEC-INL-01
(`unsafe-inline`), SEC-URL-01 (Logo-Abruf), OPS-02 (CI), SUP-01/02, DOC-01,
PRIV-04. Dazu **alle Befunde zweier unabhängiger Prüfrunden**: in Runde 1
ein P0 (eine fremde Datei konnte über ein nicht authentifiziertes Feld den
Arbeitsstand ersetzen und über unmaskierte Werte das Passwort abgreifen),
fünf P1 und 13 P2; in Runde 2 ein P1 und drei P2 in der Tresorlogik. Details:
[26](26_INDEPENDENT_REVIEW_V250.md).

**Was ändert sich für Anwenderinnen und Anwender?**
- Beim ersten Start wird ein Passwort vergeben (mindestens 12 Zeichen). Es ist
  **nicht wiederherstellbar** — regelmäßige verschlüsselte Exporte sind Pflicht.
- Nach jedem Öffnen, Neuladen und nach Inaktivität muss entsperrt werden.
- Vorhandene Daten aus 2.4.x werden beim ersten Start umgestellt.
- Logos werden nur noch hochgeladen, nicht mehr per Internetadresse geladen.
- Ältere Kopien der Programmdatei sollten gelöscht werden.

**Testergebnisse** (lokal, Commit des RC, siehe [27](27_RELEASE_CANDIDATE_V250.md)):
40/40 Szenarien in Chromium, 29/29 in WebKitGTK, 10/10 statische Prüfungen,
6/6 Startszenarien inkl. Neustart aus verschlüsseltem Bestand, 142/142
integrierte Selbsttests, Release reproduzierbar. Alle Testdaten synthetisch.

**Browserkompatibilität.** Chromium (stellvertretend für Chrome/Edge) und
die WebKit-Engine (WebKitGTK) automatisiert geprüft. **Firefox und echtes
Safari nicht geprüft** (in der Prüfumgebung nicht installierbar) — manuelle
Checkliste in 27. WebKitGTK ist nicht gleich Safari.

**Score vorher/nachher** (gleiche Gewichte, [15](15_RELEASE_DECISION.md)):
v2.4.1 **65** → v2.4.2 **76** → v2.5.0 RC1 **≈ 84**. Das Ziel 90 ist
**nicht** erreicht; die Gründe (Einzeldatei-Architektur, CI noch nicht auf
GitHub gelaufen, kein externer Review, Firefox/Safari ungeprüft) sind in 15
belegt.

**Restrisiken.** Eine entsperrte Anwendung ist ungeschützt; Rückspiel älterer
echter Chiffretexte wird nicht erkannt; andere Dateien können Daten löschen
oder den Speicher füllen (gemeldet, nicht verhindert); verknüpfte Datei und
Exporte sind unverschlüsselt; `style`-Attribute bleiben erlaubt; der Review
stammt von derselben Modellfamilie (Unabhängigkeit „mittel“).

**Offene organisatorische Maßnahmen** (nur durch den Maintainer, siehe 27 F-1
bis F-7): Push und CI-Lauf auf GitHub, Merge nach `main`, Private
Vulnerability Reporting und Branch-Schutz aktivieren, Signaturschlüssel
veröffentlichen, Firefox/Safari-Checkliste, Veröffentlichung, optional
externer Sicherheitsreview. Für den Einsatz mit personenbezogenen Daten ist
zusätzlich die Datenschutz-Einordnung durch die einsetzende Organisation
nötig (diese Unterlagen ersetzen keine Rechtsberatung).

**Freigabeempfehlung: CONDITIONAL GO für v2.5.0** nach Erfüllung von F-1
(CI auf GitHub grün), F-3 (Meldeweg) und F-5 (Firefox/Safari-Checkliste).
Bis dahin bleibt der Stand ein lokaler Release Candidate. Begründung und
Gates: [27](27_RELEASE_CANDIDATE_V250.md).

---

## B. Bericht v2.4.1 / v2.4.2 (historisch)

**Prüfgegenstand:** BCM Starter Kit (`bcm-starter-kit.html`, Ausgangsstand
v2.4.1, Commit `2ba9cb8`). Mitgeprüft wurden die Dokumentation, das
Beispiel-Workbook, die Tests und die Startskripte im öffentlichen Repository.
**Stand nach Korrektur:** v2.4.2.
**Datum:** 14.12.2026.
**Art:** Statische und dynamische Prüfung (echter Chromium-Browser) mit
synthetischen Daten. Es fand kein Penetrationstest fremder Systeme statt.

## Kernaussage für das Management

Das Starter Kit ist für eine reine Offline-Einzeldatei solide gebaut. Es gibt
keinen Server, keine Netzwerkzugriffe per Skript, keine Fremdbibliotheken,
eine gehärtete Importprüfung und eine zeitgemäße Verschlüsselung.

Das Audit hat **eine ernsthafte Schwachstelle (P1)** gefunden und behoben.
Eine präparierte Workbook-Datei konnte beim Empfänger nach einem Klick
Programmcode ausführen und damit alle im Browser gespeicherten BCM-Daten
auslesen. Für ein öffentlich verfügbares Werkzeug, dessen Dateien typischerweise
per E-Mail zwischen Unternehmen und Beratern ausgetauscht werden, ist das
relevant.

Außerdem wurden **zwei Datenschutzmängel** behoben:
- Die Funktion „Für Weitergabe bereinigen“ ließ den vollständigen Datenstand
  als automatische Sicherung im Browser zurück.
- Eine fremde Datei konnte über eine Logo-Adresse unbemerkt einen Abruf bei
  einem beliebigen Server auslösen (Tracking).

| Kennzahl | Vor dem Audit (v2.4.1) | Nach Korrektur (v2.4.2) |
|---|---|---|
| Offene P0 / P1 / P2 | 0 / **1** / **1** | 0 / 0 / 0 |
| Offene P3 / P4 | 7 / 5 | 4 / 5 (davon 1 akzeptiert, 1 Bestätigung offen, 1 durch die Korrektur entstanden: DOC-01) |
| Software Health Score | **65 / 100** | **76 / 100** |
| Integrierte Selbsttests | 132 | 135 (alle bestanden) |
| Automatisierte Sicherheits-Regressionen | 0 | 10 Prüfungen (`test/regression-security.mjs`) |

## Freigabeentscheidung

**v2.4.1 (derzeit öffentlich auf `main`): NO GO.** Der Stand enthält einen
offenen P1-Befund.

**v2.4.2: CONDITIONAL GO.** Es gibt keine offenen P0-, P1- oder P2-Befunde,
alle Korrekturen sind erneut geprüft. Bedingungen:
1. v2.4.2 zeitnah auf `main` veröffentlichen, weil der P1 in v2.4.1 öffentlich nachvollziehbar ist.
2. Auf GitHub „Private vulnerability reporting“ aktivieren (OPS-01, 5 Minuten).
3. Bestätigen, dass die Namen im Demo-Workbook fiktiv sind (PRIV-04).

Details: [15_RELEASE_DECISION.md](15_RELEASE_DECISION.md).

## Was umgesetzt wurde (v2.4.2)

| Befund | Wirkung für Nutzende |
|---|---|
| SEC-XSS-01 (P1) | Präparierte Namen führen keinen Code mehr aus; Sonderzeichen funktionieren unverändert. |
| PRIV-01 (P2) | „Nur bereinigen“ entfernt jetzt wirklich alle Daten, auch die automatischen Sicherungen. Wer eine Kopie behalten will, nutzt „Erst als JSON sichern, dann bereinigen“. |
| PRIV-02 (P3) | Eine Logo-Adresse aus importierten Dateien wird nicht übernommen. Es erscheint ein Hinweis, ein hochgeladenes Logo bleibt erhalten. |
| SEC-CSV-01 (P3) | Der CSV-Export kann keine Excel-Formeln mehr einschleusen. |
| SEC-CSP-01 (P3) | Die neue Sicherheitsrichtlinie im Browser blockiert Datenabfluss per Skript als zweite Verteidigungslinie. |

## Was als Vorschlag offen bleibt (keine einfachen Änderungen)

- **Strategisch (6–10 PT):** Umbau der 175 Inline-Handler auf zentrale Ereignisbehandlung. Erst damit ist eine strikte Sicherheitsrichtlinie ohne `unsafe-inline` möglich.
- **Optional (5–8 PT):** verschlüsselte Speicherung im Browser für geteilte Geräte.
- **Betrieb (zusammen ca. 1,5 PT):**
  - CI-Pipeline für die Tests;
  - Prüfsummen für Releases;
  - Versionsbindung des Testwerkzeugs.

Siehe [14_REMEDIATION_ROADMAP.md](14_REMEDIATION_ROADMAP.md).

## Grenzen dieser Prüfung

- Dynamisch geprüft wurde ausschließlich in Chromium. Firefox und Safari sind
  ungetestet (siehe [01](01_SCOPE_AND_LIMITATIONS.md)).
- Eine vollständige Zeilen-für-Zeilen-Durchsicht aller 11.600 Zeilen fand
  nicht statt. Geprüft wurden alle sicherheitsrelevanten Senken
  (HTML-Ausgabe, Inline-Handler, URL, Import, Krypto, Speicher, Export).
- Rechtliche Einordnungen (DSGVO, CRA) sind fachliche Hinweise und ersetzen
  keine Rechts- oder Datenschutzberatung. Die zuständigen Fachabteilungen
  (Datenschutz, Informationssicherheit, Recht) sollten einbezogen werden.
