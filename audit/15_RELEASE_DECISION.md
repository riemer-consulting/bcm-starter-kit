# 15 — Freigabeentscheidung und Software Health Score

## Entscheidung

| Stand | Entscheidung | Begründung |
|---|---|---|
| **v2.4.1** (öffentlich bis zu diesem Commit) | **NO GO** | offener P1 (SEC-XSS-01, CONFIRMED, ausnutzbar über eine geteilte Datei) |
| **v2.4.2** | **CONDITIONAL GO** | Kein offener P0, P1 oder P2. Alle Korrekturen sind gegen alten und neuen Stand verifiziert (13_TEST_EVIDENCE E-10). Offene P3 und P4 haben einen Maßnahmenplan. |
| **v2.5.0 RC1** (lokal, unveröffentlicht) | **CONDITIONAL GO** | Kein offener P0, P1 oder P2 nach zwei unabhängigen Prüfrunden (26); alle Korrekturen durch automatisierte Tests abgesichert; Gates in 27. Bedingungen: CI-Lauf auf GitHub grün (F-1), Meldeweg aktiv (F-3), Firefox-/Safari-Checkliste bestanden (F-5). |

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

## Software Health Score v2.5.0 (Release Candidate 1)

Gleiche Kategorien, Gewichte und Skala wie oben. Bewertet wird der Stand
**nach** dem unabhängigen Review und den Nachbesserungen (26). Punkte gibt es
nur für nachgewiesene Verbesserungen; was nicht ausgeführt oder nicht
geprüft wurde, mindert die Bewertung.

| Kategorie | Gewicht | v2.4.1 | v2.4.2 | v2.5.0 RC1 | Abdeckung | Verlässlichkeit | Begründung (v2.5.0) |
|---|---|---|---|---|---|---|---|
| IT-Sicherheit | 25 % | 55 | 80 | **88** | hoch | mittel bis hoch | keine Inline-Handler, CSP nur mit Hashes (Skript und Stylesheet), keine Bildabrufe; eine Prüfung für alle Ladewege; P0/P1 beider Prüfrunden behoben und durch T-26/T-27/T-38 abgesichert. Abzug: `style`-Attribute erlaubt, Rückspiel nicht erkennbar, kein externer menschlicher Penetrationstest, Review nur durch dieselbe Modellfamilie. |
| Datenschutz | 15 % | 60 | 82 | **90** | hoch | hoch | Verschlüsselung at rest (AES-256-GCM, PBKDF2 600.000), Schlüsselrotation, vollständige Bereinigung inkl. Dateiverknüpfung, keine Netzabrufe mehr, synthetische Demo-Daten. Abzug: verknüpfte Datei und Exporte unverschlüsselt, Eintragsnamen/-größen sichtbar, physische Löschung nicht garantierbar. |
| Architektur | 15 % | 70 | 70 | **76** | mittel | mittel | zentrale Ereignisbehandlung mit Positivliste, `SecureStore` mit geordneter Warteschlange und Sperr-Generation, eine Normalisierung für alle Ladewege. Abzug: weiterhin eine sehr große Einzeldatei (~13.000 Zeilen) mit String-HTML; die Tresorlogik ist komplex und war erst nach dem Review robust. |
| Codequalität | 10 % | 68 | 70 | **74** | mittel | mittel | zehn statische Prüfungen in CI, dokumentierte Funktionen, Regressionen gefunden und behoben. Abzug: Dateigröße, viel globaler Zustand. |
| Resilienz | 10 % | 80 | 80 | **86** | hoch | hoch | Quarantäne statt Verwerfen, abbruchsichere Migration, Vergleichen-und-Löschen, kein Sperren bei Speicherfehler, Erkennung fehlender Daten, Entsperren trotz vollem Speicher (T-09, T-11, T-29–T-31). Abzug: gemeinsamer Speicher kann von Fremddateien gefüllt oder geleert werden (nur gemeldet, nicht verhindert). |
| Betriebsfähigkeit | 10 % | 65 | 68 | **76** | mittel | mittel | CI-Workflow, reproduzierbares Release mit Prüfsummen, Release-Prozess dokumentiert, Anleitung für Repository-Einstellungen. Abzug: CI ist noch **nicht** auf GitHub gelaufen (kein Push freigegeben), Meldeweg (Private Vulnerability Reporting) und Signaturschlüssel noch nicht eingerichtet. |
| Testqualität | 5 % | 62 | 75 | **86** | hoch | hoch | 40 E2E-Szenarien (28 davon auch in WebKitGTK), 10 statische Prüfungen, 142 Selbsttests, Startup-Regression mit Neustart aus verschlüsseltem Bestand. Abzug: Firefox und echtes Safari nur per manueller Checkliste, feste Wartezeiten, T-16 ohne Dialoge. |
| Supply Chain | 5 % | 75 | 75 | **87** | hoch | hoch | weiterhin null Laufzeitabhängigkeiten; SBOM, `SHA256SUMS`, Manifest, reproduzierbarer Build aus dem Git-Stand, gepinnte Testwerkzeuge, keine Fremd-Actions. Abzug: Signatur vorbereitet, aber ohne veröffentlichten Schlüssel; Browser im CI nicht per Prüfsumme gepinnt. |
| Doku / Compliance | 5 % | 72 | 80 | **88** | hoch | hoch | Handbuch-Kapitel 33/34, Migrationsanleitung, Grenzen offen benannt, Audit 18–27, PDF mit Aktualitätsprüfung. Abzug: ältere Screenshots ohne „Sperren“-Knopf; Rechtsfragen (DSGVO-Einordnung) bleiben Aufgabe der einsetzenden Organisation. |
| **Gesamt (gewichtet)** | 100 % | **65** | **76** | **≈ 84** | | **mittel bis hoch** | |

Rechenweg v2.5.0: 0,25·88 + 0,15·90 + 0,15·76 + 0,10·74 + 0,10·86 + 0,10·76 + 0,05·86 + 0,05·87 + 0,05·88 = 22,0 + 13,5 + 11,4 + 7,4 + 8,6 + 7,6 + 4,3 + 4,35 + 4,4 = **83,55 ≈ 84**.

**Das Ziel von mindestens 90 Punkten ist nicht erreicht.** Die Lücke ist
begründet und lässt sich nicht durch weitere lokale Arbeit schließen:

| Hebel | Wirkung (geschätzt) | Voraussetzung |
|---|---|---|
| CI-Lauf auf GitHub grün, Meldeweg aktiv, Signaturschlüssel veröffentlicht | Betriebsfähigkeit +8, Supply Chain +5 → ca. +1,1 | Freigabe Push und Repository-Einstellungen durch den Maintainer |
| Externer menschlicher Sicherheitsreview ohne neue P0–P2 | IT-Sicherheit +4 → ca. +1,0 | Beauftragung |
| Firefox- und Safari-Prüfung nach Checkliste (27) | Testqualität +5 → ca. +0,3 | manuelle Durchführung auf entsprechenden Geräten |
| Aufteilung der Einzeldatei in Module mit Build-Schritt | Architektur/Codequalität deutlich | widerspricht dem Grundprinzip „eine portable Datei“; nicht empfohlen |

Mit den ersten drei Hebeln wäre ein Wert um 86–87 realistisch. 90 und mehr
würde eine grundlegende Architekturänderung erfordern, die dem Zweck des
Werkzeugs zuwiderläuft. Die Verlässlichkeit bleibt „mittel bis hoch“, weil
Firefox und Safari nicht automatisiert geprüft wurden und der Review nicht
organisatorisch unabhängig war.
