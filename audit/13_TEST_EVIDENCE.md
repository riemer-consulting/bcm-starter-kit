# 13 — Prüfnachweise

Alle aktiven Prüfungen liefen in einer isolierten Cloud-Umgebung in einem
frischen Chromium-Profil (Playwright, vorinstalliert, keine Installation
zusätzlicher Werkzeuge im Repository). Ausschließlich **synthetische Daten**
(Demo-Workbook, `@example.com`, Marker `window.__xss`, `SYNTH-…`). Externe
Requests wurden abgefangen und mit HTTP 204 beantwortet; es hat keine
Verbindung zu Fremdservern stattgefunden. Es wurden keine echten Nutzerdaten
und keine vertraulichen Informationen verarbeitet oder übertragen.

Vergleichsbasis „vorher“: `bcm-starter-kit.html` aus Commit `2ba9cb8`
(v2.4.1). „Nachher“: v2.4.2 aus diesem Commit.

## E-01 Statische Bestandsaufnahme (v2.4.1)

| Muster | Anzahl | Bewertung |
|---|---|---|
| `innerHTML`-Zuweisungen | 19 | alle Quellen geprüft; Inhalte über `escapeHtml()` bzw. statisch |
| Inline-Handler-Templates (`onclick="` u. a.) | 175 | dynamisch geprüft (E-04) |
| `escapeHtml(` / `safeJsString(` / `safeUrl(` | 314 / 99 / 18 | |
| `eval`, `new Function`, `document.write`, `insertAdjacentHTML`, `outerHTML`, `srcdoc`, `DOMParser` | 0 | PASSED |
| `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `postMessage`, `serviceWorker` | 0 | PASSED (keine Netzwerkzugriffe per Skript) |
| `Math.random` | 0 im Code (1 Kommentar) | PASSED — IDs über `crypto.randomUUID`/`getRandomValues` |
| `target="_blank"` mit `rel="noopener"` | 4/4 | PASSED |
| Content-Security-Policy | fehlte | → SEC-CSP-01 |
| `safeJsString`-Argumente aus Freitext | `f.text`, `text` (Qualitätsbefunde) | → SEC-XSS-01; übrige Argumente sind normalisierte IDs (`SAFE_ENTITY_ID_RE`), App-generierte Schlüssel oder Konstanten |

## E-02 SEC-XSS-01 — Nachweis vorher (v2.4.1)

Direktes Laden eines präparierten Workbooks:

```
onclick (decoded attr): App.qualityFindingToMassnahme('C7','','Single Point of Failure "X');window.__xss=(window.__xss||0)+1;//" hat keine Alternative.')
onclick (decoded attr): App.qualityFindingToMassnahme('Q10','','Ressource "X');window.__xss=(window.__xss||0)+1;//" ist kritisch und hat keine Alternative.')
__xss after row click: 1
```

Realistischer Weg über „JSON-Datei importieren“ (UI):

```
res_entity  | name importiert: "X&#39;);window.__xss=(window.__xss||0)+1;//" | Klicks: 2 | __xss = 2
res_quot    | name importiert: "X&quot;onmouseover=&quot;window.__xss=1"    | Klicks: 2 | __xss = 0
res_plain   | name importiert: "X');window.__xss=1;//\"<img src=x onerror=…>" | Klicks: 2 | __xss = 0
```

Ergebnis: Nur Zeichenreferenzen (`&#39;`, `&apos;`) brechen aus.
Direkte Anführungszeichen und Markup werden korrekt behandelt.

## E-03 SEC-XSS-01 — Nachweis nachher (v2.4.2)

```
res_entity  | … | Klicks: 2 | __xss = 0
res_quot    | … | Klicks: 2 | __xss = 0
res_plain   | … | Klicks: 2 | __xss = 0
```

Funktionsnachweis (Sonderzeichen bleiben erhalten):

```
Titel im Dialog: Single Point of Failure "Müller & Söhne "ERP" O'Neil <Test> \ Pfad" hat keine Alternative.
Maßnahmen vorher/nachher: 5 6
Neue Maßnahme-Titel enthält Originalnamen unverändert: true
Regressionslogik bewertet safeJsString als sicher: true   (v2.4.1: false)
```

## E-04 Fuzzing aller Inline-Handler

Skript: `audit/evidence/fuzz-inline-handlers.cjs`. Jedes Textfeld des
Demo-Workbooks erhält reihum eines von 10 Payloads (Zeichenreferenzen,
Backslash, Markup, `javascript:`). Danach werden 10 Ansichten und 8
Prozess-Reiter für 3 Prozesse gerendert. Jeder Inline-Handler wird in einer
Sandbox ausgewertet (`with`+Proxy, App-Funktionen gestubbt); nur ein
Ausbruch kann den echten Marker erhöhen.

| Stand | Geprüfte Handler | Treffer | Betroffene Stelle |
|---|---|---|---|
| v2.4.1 | 1.962 | 24 (alle Regel C7, Payloads `&#39;` und `&apos;`) | `qualityFindingToMassnahme` |
| v2.4.2 | 1.962 | **0** | – |

Ergänzend ohne Treffer, vorher wie nachher:
- Druckaufbau (`kurz`, `vollstaendig`, `massnahmen`, `einzelprozess`): 0 injizierte Elemente und 0 Handler.
- Workshop-Modus, GF-Ansicht (88 Handler), globale Suche (9 Suchbegriffe), Befehlspalette, Hilfe: 0 Treffer.

## E-05 Import-Härtung (PASSED)

```
Prototype Pollution  top / nested / meta / >50 Ebenen tief : valid, polluted: []
Typverwirrung        null, 42, "str", [], processes:"x", … : sauber abgelehnt bzw. normalisiert, keine Exception
Mengenlimit          1001 Prozesse                          : "Die Datei enthält 1001 Prozesse — das Limit liegt bei 1000."
Textlimit            Name mit 200.000 Zeichen               : auf 1000 Zeichen gekürzt (mit Warnung)
Größe/Laufzeit       18,3 MB / 5.000 Ressourcen             : JSON.parse 22 ms, validateImportData 1.015 ms
```

## E-06 Kryptografie (PASSED)

Statische Prüfung von `encryptWorkbookJson()` und `decryptWorkbookJson()`:
- AES-GCM (authentifiziert);
- PBKDF2-HMAC-SHA256 mit 600.000 Runden;
- Salt 16 Byte und IV 12 Byte, beide frisch je Export über `getRandomValues`;
- KDF-Parameter stehen in der Datei, die Plausibilitätsgrenzen liegen bei 100.000 bis 5.000.000;
- Mindestlänge 12 Zeichen;
- entschlüsselte Daten durchlaufen `validateImportData()`.

Messung: 600.000 Runden dauern 118 ms, das Maximum von 5.000.000 Runden 873 ms. Die Berechnung läuft asynchron, ein DoS durch eine präparierte Datei ist damit nicht relevant. Der Roundtrip funktioniert auch unter der neuen CSP.

## E-07 PRIV-01 Bereinigung

```
v2.4.1: {"keys":["bcm_autobackup_2","bcm_autobackup_1","bcm_workbook_v1"],"keysWithMarker":["bcm_autobackup_2"]}
v2.4.2: {"keys":["bcm_workbook_v1"],"keysWithMarker":[]}
```

`bcm_workbook_v1` ist nach der Bereinigung ein leerer Standardstand. Er entsteht durch das erneute Rendern und enthält keine Nutzdaten.

## E-08 PRIV-02 Logo-URL

```
v2.4.1: logoUrl nach Import: https://tracker.example.com/pixel.png?id=opfer1 | Externe Requests: [ 'https://tracker.example.com/pixel.png?id=opfer1' ]
v2.4.2: logoUrl nach Import: (leer)                                         | Externe Requests: []
```

## E-09 CSP und CSV (v2.4.2)

```
CSV Zeile mit HYPERLINK: "'=HYPERLINK(""https://example.com/x"",""Klick"")";"IT-Betrieb";…
CSV Zeile mit SUM:       "'@SUM(1+1)";"Einkauf";…
fetch nach extern:       BLOCKIERT: Failed to fetch
Krypto-Roundtrip unter CSP: {"a":1}
Selbsttest unter CSP:    135/135
CSP-Verletzungen:        [ 'connect-src https://example.com/exfil' ]   ← nur der absichtliche Test-Request
```

## E-10 Regressionstests im Repository

`node test/regression-security.mjs`:

| Prüfung | v2.4.2 | v2.4.1 |
|---|---|---|
| SEC-XSS-01 kein Code ausgeführt | PASS | FAIL |
| SEC-XSS-01 Sonderzeichen unverändert | PASS | FAIL |
| SEC-CSP-01 keine CSP-Verletzung im Betrieb | PASS | PASS (keine CSP vorhanden) |
| SEC-CSP-01 fetch extern blockiert | PASS | FAIL |
| SEC-CSV-01 Formeln neutralisiert | PASS | FAIL |
| Integrierte Selbstprüfung | PASS 135/135 | PASS 132/132 |
| PRIV-01 keine Daten nach Bereinigung | PASS | FAIL |
| PRIV-02 kein externer Abruf | PASS | FAIL |
| PRIV-02 kein Abruf über wiederhergestellte Version (Phase 8) | PASS | FAIL |
| PRIV-01 zweiter Tab schreibt nicht zurück (Phase 8) | PASS | FAIL |

Summe: v2.4.2 10/10 PASS, v2.4.1 8 FAIL.

`node test/regression-chrome-startup.mjs` (bestehender Test) auf v2.4.2: alle Szenarien PASS. Geprüft wurden:
- leer;
- Altbestand Schema 1, minimal;
- Altbestand Schema 1, realistisch;
- Schema zu neu;
- beschädigtes JSON;
- aktueller Stand.

## E-11 Öffentliches Repository

- **Geheimnisse:** Die Suche im Arbeitsbaum und in allen 51 Commits der Historie (AWS-, GitHub-, Slack- und OpenAI-Muster, private Schlüssel, Passwortzuweisungen) ergab keine Treffer. Ausgenommen sind die synthetischen Testpasswörter der Selbsttests.
- **E-Mail-Adressen:** nur `@example.com` und Platzhalter wie `name@firma.de` und `dummy@deine-domain.de`.
- **Commit-Autoren:** ausschließlich `noreply@anthropic.com`.
- **Dateitypen:** keine `.env`-, `.pem`-, `.key`- oder Datenbankdateien.
- **Private Vulnerability Reporting:** `{"enabled":false}` (→ OPS-01).
- **Branch-Protection:** HTTP 403, mit den Rechten dieser Sitzung nicht prüfbar (NOT TESTED).

## E-12 Gemeinsamer `file://`-Ursprung (Chromium)

Eine Probe wurde im localStorage der App gesetzt und anschließend aus
anderen lokal geöffneten Dateien gelesen:

```
eigene Seite liest Probe:                          SYNTH-ORIGIN-TEST
andere file://-Seite (anderes Verzeichnis) liest:  SYNTH-ORIGIN-TEST
andere Datei im gleichen Verzeichnis liest:        SYNTH-ORIGIN-TEST
```

Ein erster Versuch über das Autosave lieferte `false`. Ursache war das
verzögerte Speichern (Debounce): Der Wert war zum Prüfzeitpunkt noch nicht
geschrieben. Das ist als Fehler im Testdesign dokumentiert; die direkte Probe
ist maßgeblich.

Ergebnis: CONFIRMED. Jede lokal in Chromium geöffnete HTML-Datei kann den
Arbeitsstand lesen. Das ist Teil des Restrisikos PRIV-03 und T-08.

## E-13 Phase 8: unabhängige Prüfung der Korrekturen

Ein separater Prüfagent erhielt nur den Diff und die Aufgabe, Fehler zu
finden. Er kannte die Bewertung dieses Audits nicht. Ergebnis: fünf Hinweise
zu den Korrekturen, zwei davon substanziell. Alle wurden umgesetzt und
erneut verifiziert:

| Nr. | Review-Befund | Maßnahme | Retest |
|---|---|---|---|
| R-1 | PRIV-02 umgehbar über `versions[].snapshot.meta.logoUrl` und „Version wiederherstellen“ | `stripUntrustedLogoUrl()` in `restoreVersion()` | Restore: `logoUrl = ""`, 0 Requests (v2.4.1: 1 Request) |
| R-2 | Eigene Logo-URL ging bei „Datei öffnen“ oder Re-Import verloren (Funktionsverlust) | URL bleibt, wenn sie der in diesem Browser bereits eingetragenen entspricht | eigene URL bleibt erhalten; fremde wird verworfen (mit Warnung); in einem frischen Browser wird auch die eigene einmalig verworfen (bewusst) |
| R-3 | „Erst sichern, dann bereinigen“ ohne Sicherheitsnetz bei gescheitertem Download | Bestätigungstext fordert zur Kontrolle des Downloads auf | Sichtprüfung im Code |
| R-4 | Ein zweiter offener Tab schrieb die gelöschten Daten per Autosave zurück | Signal `bcm_purge_signal` → andere Tabs laden neu | Marker in 0 Schlüsseln (v2.4.1: 3) |
| R-5 | Veralteter Sicherheitskommentar (Suche), Changelog-Zählung, CSV-Kommentar | korrigiert | – |

Vom Reviewer unabhängig bestätigt:
- `safeJsString` ist an allen 99 Aufrufstellen korrekt (332 unterschiedliche Handler, echte Klicks).
- Die CSP ist syntaktisch gültig und verursacht keine Funktionsbrüche.
- `purgeAllLocalWorkbookData` löscht keine fremden Schlüssel.
- Die CSV-Neutralisierung ist korrekt.
- Die neuen Selbsttests haben kein Risiko falscher Ergebnisse.

Abschlusslauf auf dem Endstand:
- Selbsttest 135/135;
- Sicherheitsregression 10/10;
- Startup-Regression alle PASS;
- Fuzz 1.962 Handler / 0 Treffer;
- Druck und Overlays ohne Treffer;
- CSP ohne Verletzung im Betrieb.
