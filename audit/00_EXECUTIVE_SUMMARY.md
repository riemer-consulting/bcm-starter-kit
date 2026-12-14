# 00 — Executive Summary: Security- und Privacy-Audit BCM Starter Kit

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
