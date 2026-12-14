# 15 — Freigabeentscheidung und Software Health Score

## Entscheidung

| Stand | Entscheidung | Begründung |
|---|---|---|
| **v2.4.1** (öffentlich bis zu diesem Commit) | **NO GO** | offener P1 (SEC-XSS-01, CONFIRMED, ausnutzbar über eine geteilte Datei) |
| **v2.4.2** | **CONDITIONAL GO** | Kein offener P0, P1 oder P2. Alle Korrekturen sind gegen alten und neuen Stand verifiziert (13_TEST_EVIDENCE E-10). Offene P3 und P4 haben einen Maßnahmenplan. |

### Bedingungen für v2.4.2

1. **Veröffentlichung:** v2.4.2 ersetzt v2.4.1 auf `main`. Wer v2.4.1 heruntergeladen hat, sollte die Datei ersetzen. Das betrifft insbesondere alle, die Workbook-Dateien von Dritten importieren.
2. **OPS-01:** Private Vulnerability Reporting aktivieren, damit der in SECURITY.md genannte Meldeweg tatsächlich existiert.
3. **PRIV-04:** Bestätigen, dass die Namen im Demo-Workbook fiktiv sind.
4. **Restrisiken bewusst akzeptieren**, siehe unten. Die Akzeptanz erfolgt durch den Maintainer bzw. die einsetzende Organisation, nicht durch das Audit.

### Akzeptierte bzw. zu akzeptierende Restrisiken

| ID | Restrisiko | Mitigation |
|---|---|---|
| SEC-INL-01 | Die CSP benötigt `'unsafe-inline'`; bei einem künftigen Escaping-Fehler bleiben Abfluss über Bild-Request oder Navigation möglich. | korrektes Escaping, verifiziert durch Fuzz-Test und Selbsttest; Umbau geplant (90 Tage) |
| PRIV-03 | Klartext im Browser; gemeinsamer `file://`-Ursprung in Chromium | dokumentiert; Bereinigung; Einsatzempfehlung in 05 |
| SEC-URL-01 | Eine manuell gesetzte Logo-URL lädt von einem Fremdserver. | bewusste Nutzerentscheidung, dokumentiert |
| Browserabdeckung | Firefox und Safari dynamisch ungetestet | geringe Wahrscheinlichkeit eines Funktionsbruchs; Test in Roadmap (90 Tage) |

## Software Health Score

Skala 0–100 je Kategorie. **Abdeckung** = Anteil der Kategorie mit belastbarer Evidenz.
**Verlässlichkeit** = Vertrauen in die Bewertung. Ungetestet wird nicht als bestanden gewertet,
sondern mindert die Punktzahl.

| Kategorie | Gewicht | v2.4.1 | v2.4.2 | Abdeckung | Verlässlichkeit | Begründung (v2.4.2) |
|---|---|---|---|---|---|---|
| IT-Sicherheit | 25 % | 55 | 80 | hoch | hoch | P1 behoben, CSP. Abzug für `unsafe-inline` und fehlende Release-Integrität. |
| Datenschutz | 15 % | 60 | 82 | hoch | hoch | Löschung und Privacy by Default korrigiert. Abzug für Klartext at rest und gemeinsamen Ursprung. |
| Architektur | 15 % | 70 | 70 | mittel | mittel | zweckmäßig; String-HTML mit Inline-Handlern; sehr große Einzeldatei |
| Codequalität | 10 % | 68 | 70 | mittel | mittel | gute Dokumentation; Doku-Drift korrigiert |
| Resilienz | 10 % | 80 | 80 | mittel | hoch | Recovery, Backups und Migration geprüft; Tab-Konflikt nur statisch |
| Betriebsfähigkeit | 10 % | 65 | 68 | mittel | mittel | keine Installation nötig; aber keine CI, keine Prüfsummen, Meldeweg inaktiv |
| Testqualität | 5 % | 62 | 75 | hoch | hoch | 135 Selbsttests und 2 Browser-Regressionen; keine CI; nur Chromium |
| Supply Chain | 5 % | 75 | 75 | hoch | hoch | null Abhängigkeiten; kein SBOM und keine Signatur |
| Doku / Compliance | 5 % | 72 | 80 | hoch | hoch | Doku präzisiert; PDF veraltet (DOC-01) |
| **Gesamt (gewichtet)** | 100 % | **65,0 ≈ 65** | **76,1 ≈ 76** | | **mittel bis hoch** | |

Rechenweg v2.4.2: 0,25·80 + 0,15·82 + 0,15·70 + 0,10·70 + 0,10·80 + 0,10·68 + 0,05·75 + 0,05·75 + 0,05·80 = 76,1.

Rechenweg v2.4.1: 0,25·55 + 0,15·60 + 0,15·70 + 0,10·68 + 0,10·80 + 0,10·65 + 0,05·62 + 0,05·75 + 0,05·72 = 65,0.

Die Gesamtverlässlichkeit ist „mittel bis hoch“, weil nur Chromium dynamisch
geprüft wurde und keine vollständige Zeilenprüfung stattfand
(siehe 01_SCOPE_AND_LIMITATIONS).
