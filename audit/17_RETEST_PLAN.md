# 17 — Retest-Plan

## Bei jeder Änderung an `bcm-starter-kit.html` (ab v2.5.0)

1. **CSP-Hashes:** `node tools/build/csp.mjs --write` (nach jeder Änderung am
   `<script>`- oder `<style>`-Element), danach `--check`.
2. **Gesamtlauf wie in CI:** `git show 0d1629f:bcm-starter-kit.html > /tmp/bcm-v2.4.2.html`
   und `node test/run-all.mjs --legacy /tmp/bcm-v2.4.2.html`. Erwartet:
   - statische Prüfungen S-01 bis S-10 bestanden;
   - Startup-Regression 6/6 (inkl. Neustart aus verschlüsseltem Bestand, ohne Konsolenfehler);
   - E2E Chromium 40/40 (`--strict`), WebKitGTK 28/28 (`xvfb-run`);
   - Release-Verifikation OK.
3. **Selbstprüfung:** Strg+Alt+T, erwartet alle Tests bestanden (aktuell 142;
   in T-17 automatisiert).
4. **Handbuch geändert?** `node tools/docs/build-handbook-pdf.mjs`, sonst schlägt S-10 fehl.
5. **Firefox/Safari:** vor einer Veröffentlichung die manuelle Checkliste in
   [27](27_RELEASE_CANDIDATE_V250.md) abarbeiten.

Bis v2.4.2 galt (historisch): `node --check`, Selbstprüfung (135),
`test/regression-security.mjs` (10× PASS), Fuzz-Skript
`audit/evidence/fuzz-inline-handlers.cjs`. Das Fuzz-Skript zielt auf die
entfernten Inline-Handler; seine Aufgabe übernehmen T-14, T-16 und T-27.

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
