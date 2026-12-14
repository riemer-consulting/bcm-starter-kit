# 17 — Retest-Plan

## Bei jeder Änderung an `bcm-starter-kit.html`

1. **Syntax:** Inline-Skript extrahieren und mit `node --check` prüfen.
2. **Selbstprüfung:** Datei öffnen, Strg+Alt+T drücken. Erwartet: alle Tests bestanden, aktuell 135.
3. **Startup:** `node test/regression-chrome-startup.mjs`. Erwartet: alle Szenarien PASS.
4. **Sicherheit:** `node test/regression-security.mjs`. Erwartet: 10× PASS.
5. **Fuzz:** `node audit/evidence/fuzz-inline-handlers.cjs`. Erwartet: `Treffer: 0 | realer Marker: 0 | externe Requests: 0`.

Voraussetzung für 3–5: Playwright lokal, siehe Kopf der Testdateien. Die
Tests laufen ausschließlich mit synthetischen Daten in einem frischen
Browserprofil.

## Gezielte Retests je Befund

| Befund | Retest | Abnahme |
|---|---|---|
| SEC-XSS-01 | Selbsttest „safeJsString …“, Sicherheitsregression, Fuzz | 0 Ausführungen; Sonderzeichen unverändert |
| PRIV-01 | Sicherheitsregression PRIV-01; manuell: Daten anlegen, Sicherung erzeugen, „Nur bereinigen“, dann Einstellungen → Wiederherstellung und Sicherungen | keine Sicherungen, keine Recovery-Daten |
| PRIV-02 | Selbsttest Logo-URL, Sicherheitsregression PRIV-02 | 0 externe Requests; Hinweis beim Import |
| SEC-CSV-01 | Selbsttest CSV, Sicherheitsregression | Apostroph vor `= + - @ Tab CR` |
| SEC-CSP-01 | Sicherheitsregression; manuell DevTools-Konsole auf CSP-Meldungen prüfen (alle Ansichten, Druck, Export, Logo hochladen) | keine Verletzung im Normalbetrieb |
| SEC-INL-01 (nach Umbau) | CSP ohne `'unsafe-inline'`, komplette Regression und Fuzz | keine Verletzung, alle Tests grün |

## Erweiterungen bei nächster Gelegenheit

- Ausführung von Schritt 1–5 in CI (OPS-02).
- Dieselben Tests mit Firefox und WebKit (Playwright `firefox`, `webkit`).
- Neue Inline-Handler oder Ausgabestellen in den Fuzz-Test aufnehmen. Er erfasst automatisch alle `on*`-Attribute der gerenderten Ansichten. Neue Ansichten oder Modale müssen in der Routenliste ergänzt werden.

## Retest dieses Audits

Die Korrekturen in v2.4.2 wurden bereits erneut verifiziert (13_TEST_EVIDENCE
E-03, E-04, E-07 bis E-10). Ein unabhängiger Retest durch eine zweite Person
wird empfohlen, bevor das Kit in einer Umgebung mit hohem Schutzbedarf
eingesetzt wird.
