# 18 — Sicherheitshärtungskonzept v2.5.0

## Ausgangslage

v2.4.2 hatte keine offenen P0-, P1- oder P2-Befunde (Freigabe: CONDITIONAL GO,
Health Score 76). Drei zurückgestellte Punkte begrenzten die Sicherheit
strukturell:

| Punkt | Problem | Folge |
|---|---|---|
| SEC-INL-01 | 175 Handler-Templates erzeugten Inline-JavaScript aus Zeichenketten | Die CSP brauchte `'unsafe-inline'`; jeder künftige Escaping-Fehler wäre sofort ausführbar gewesen. |
| PRIV-03 | Arbeitsstand, Sicherungen und Recovery-Daten lagen im Klartext im localStorage | Jede lokal geöffnete HTML-Datei (gemeinsamer `file://`-Ursprung in Chromium) konnte alles lesen. |
| OPS-02, SUP-01, SUP-02 | Keine CI, keine Prüfsummen, ungepinnte Werkzeuge | Regressionen und Manipulationen wären unbemerkt geblieben. |

## Ziele und Leitlinien

1. **Daten bleiben Daten.** Kein Weg darf aus Nutzdaten ausführbaren Code
   machen, auch nicht bei einem künftigen Escaping-Fehler.
2. **Defense in Depth.** Das Escaping ist die erste Linie, Datenattribute plus
   Positivliste die zweite, die strikte CSP die dritte.
3. **Schutz im Ruhezustand.** Es gibt keine dauerhaft gespeicherten Klartextdaten
   und keinen gespeicherten nutzbaren Schlüssel.
4. **Keine neuen Abhängigkeiten, keine Netzwerkzugriffe, keine Hintertüren.**
5. **Fehler werden nie als Erfolg gemeldet.** Das gilt besonders für Migration und Speicherung.
6. **Nachweisbarkeit.** Jede Maßnahme hat automatisierte Tests, die
   gegen den alten Stand fehlschlagen würden.

## Maßnahmenübersicht

| Ebene | Maßnahme | Dokument |
|---|---|---|
| Eingabe/Ausgabe | Escaping (unverändert), Importvalidierung (unverändert) | 04 (Audit) |
| Interaktion | 264 Inline-Handler durch JSON-Datenattribute und einen zentralen Dispatcher mit Positivliste ersetzt; im gesperrten Zustand ist nur eine reduzierte Positivliste aktiv | [22](22_CSP_VALIDATION.md) |
| Browser-Richtlinie | CSP: Skript nur per SHA-256-Hash, kein `unsafe-inline`/`unsafe-eval`, `default-src`/`connect-src`/`object-src`/`frame-src`/`worker-src`/`base-uri`/`form-action` = `'none'` | [22](22_CSP_VALIDATION.md) |
| Speicherung | AES-256-GCM je Eintrag, DEK nur im Arbeitsspeicher, umhüllt per PBKDF2 (600.000 Runden) | [19](19_ENCRYPTION_ARCHITECTURE.md), [20](20_KEY_MANAGEMENT.md) |
| Bedienung | Einrichtung, Entsperren mit Verzögerung, Sperren aller Tabs, automatische Sperre, Passwortwechsel, „Passwort vergessen“ ohne Hintertür | [20](20_KEY_MANAGEMENT.md), Handbuch Kap. 33 |
| Migration | Verschlüsseln, unabhängig prüfen, erst dann Klartext entfernen; Fortsetzung nach Abbruch; Platzhalter für Altversionen | [21](21_DATA_MIGRATION.md) |
| Integrität | Manipulierte Einträge werden erkannt und in Quarantäne verschoben | [19](19_ENCRYPTION_ARCHITECTURE.md) |
| Qualitätssicherung | 9 statische Prüfungen, 25 Browser-Szenarien (Chromium, WebKitGTK), 140 Selbsttests, CI ohne Fremd-Actions | [24](24_CICD_SECURITY.md), [16](16_TEST_COVERAGE_MATRIX.md) |
| Lieferkette | Reproduzierbarer Build, `SHA256SUMS`, Manifest, SBOM, Inhaltsprüfung, Signaturverfahren | [25](25_RELEASE_INTEGRITY.md) |

## Bewusste Entscheidungen und Alternativen

| Entscheidung | Begründung | Verworfene Alternative |
|---|---|---|
| Verschlüsselung ist **verpflichtend** (kein „ohne Passwort“-Modus) | Die Abnahme verlangt, dass keine sensiblen Daten im Klartext dauerhaft gespeichert werden. Ein optionaler Modus würde in der Praxis meist abgewählt. | Optionale Verschlüsselung |
| Schlüssel **nur im Arbeitsspeicher**, jeder Tab entsperrt einzeln | Jeder persistente Ablageort (sessionStorage, IndexedDB) wäre für eine fremde `file://`-Datei erreichbar. | Schlüssel in sessionStorage zwischenspeichern |
| Datenschlüssel umhüllt statt direkt passwortabgeleitet | Trennung von Passwort und Datenschlüssel; ein beschädigter Eintrag betrifft nur sich selbst. **Nach dem Review (CR-P2-1)** erneuert der Passwortwechsel trotzdem den Datenschlüssel und verschlüsselt alle Einträge neu, damit ein früher kopierter Schlüsseldatensatz wertlos wird. | nur neu umhüllen (ursprünglicher Entwurf) |
| Ein Hash statt einer Nonce in der CSP | Bei `file://` gibt es keinen Server, der je Abruf eine Nonce setzen könnte. | Nonce |
| Skript bleibt inline (eine Datei) | Das Grundprinzip „eine portable Datei“ bleibt erhalten; ein externes Skript würde zwei Dateien erfordern. | `app.js` neben der HTML-Datei |
| `style`-Attribute bleiben erlaubt (`style-src-attr 'unsafe-inline'`), `<style>`-Elemente nur per Hash | Tausende dynamische `style`-Attribute; ein Umbau wäre ein vollständiges Redesign der Darstellung. Nach dem Review sind injizierte `<style>`-Elemente und Bildabrufe blockiert, das Restrisiko beschränkt sich auf Layout-Manipulation. Siehe 22. | Hash/Nonce für alle Styles |
| Kein Logo per Internetadresse | Bildabrufe waren nach einer Injektion ein Abflusskanal; `img-src data:` schließt ihn. Das Hochladen bleibt. | `img-src https:` |
| Kein externes Krypto-Paket | Die Web Crypto API ist in allen Zielbrowsern vorhanden und geprüft; „keine eigene Kryptografie“. | JS-Kryptobibliothek |

## Restrisiken (bewusst)

Die Liste steht in [27](27_RELEASE_CANDIDATE_V250.md) und im Befundregister
(`11`). Die wichtigsten:
- Eine entsperrte Anwendung ist ungeschützt.
- Rollback durch einen Angreifer mit Schreibzugriff wird nicht erkannt.
- Die verknüpfte Datei und Exporte sind unverschlüsselt.
- `style`-Attribute bleiben erlaubt (`style-src-attr 'unsafe-inline'`).
- Firefox und Safari sind nicht automatisiert getestet.
