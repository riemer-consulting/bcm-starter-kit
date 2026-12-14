# 22 — CSP und Ereignisbehandlung: Validierung (AP1)

## Inventar und Umstellung

| Kategorie | v2.4.2 | v2.5.0 |
|---|---|---|
| Inline-Handler-Vorkommen im Quelltext | 264, davon `click` 178, `change` 74, `input` 6, `blur` 2, `focus` 2, `error` 1, `mouseover` 1; vier stehen in Selbsttest-Payloads | **0** (S-03) |
| Hilfsfunktionen mit JS-Code-String-Parameter (`choiceCard`, `quickAction`, `statTile`, `kpiTile`, Suchtreffer) | 5 | 0 (erhalten jetzt Aktionsattribute) |
| Laufzeit-Handler im Demo-Workbook (alle Ansichten und Reiter) | 1.962 `on*`-Attribute | **0** `on*`-Attribute, nur `data-on-*` (T-14, T-16) |
| Code aus Zeichenketten (`eval`, `new Function`, String-Timer, `javascript:`) | 0 im App-Code | 0 (S-04) |
| Skript-Elemente | 1 | 1, ohne Attribute (S-01) |
| Ereignis-Listener | je Render neu (`bindGlobalListeners` für die Suche) | zentrale Delegation **einmalig** (Flag `ACTION_DELEGATION_BOUND`); Aktivitäts- und Sperr-Listener einmalig (`AUTOLOCK_BOUND`); die Suche wird mit dem Element neu erzeugt, keine Mehrfachregistrierung |

**Nachweis der Funktionsgleichheit:**
- Die Zahl der bedienbaren Elemente stimmt in 19 Kontexten (alle Ansichten, Reiter, GF-Ansicht) exakt mit v2.4.2 überein.
- Alle 1.064 Handler-Instanzen sind semantisch identisch. Dafür wurde der alte Code dekodiert und der neue aus JSON in Aufrufschreibweise rückübersetzt (DEVLOG Schritt 1).
- T-16 klickt in Chromium und WebKitGTK jedes nicht zerstörende Element aller Ansichten an (über 800 Klicks) und löst alle `change`- und `input`-Ereignisse aus. Dabei traten 0 Fehler auf.

## Dispatcher-Sicherheit

- Funktionsnamen werden nur aufgelöst, wenn sie eigene Methoden des
  `App`-Objekts sind oder in der festen Liste `actionGlobals()` stehen:
  `go`, `closeModal`, `render`, `hideElement`, `resUpdate`, `resUpdateNested`,
  `massUpdate` und `resilienzComment`.
- Prototyp-Eigenschaften (`__proto__`, `constructor`) und beliebige globale
  Funktionen werden abgewiesen (Selbsttest).
- `act()` wirft schon beim Erzeugen, wenn eine Aktion nicht freigegeben oder
  ein Ereignis nicht unterstützt ist. Ein Tippfehler im Code fällt damit beim
  Rendern auf.
- Argumente sind JSON-Daten. Die Platzhalter `value`, `checked` und `el`
  werden zur Laufzeit durch Werte des auslösenden Elements ersetzt. Nutzdaten
  sind Strings und können keine Platzhalter erzeugen.
- Im gesperrten Zustand sind nur `LOCKED_ALLOWED_ACTIONS` ausführbar. Das sind
  Tresor- und Lizenzaktionen sowie das Schließen von Dialogen.

## Richtlinie (erzeugt von `tools/build/csp.mjs`)

```
default-src 'none'; script-src 'sha256-…'; style-src 'unsafe-inline'; style-src-elem 'sha256-…';
style-src-attr 'unsafe-inline'; img-src data:; connect-src 'none'; font-src 'none'; media-src 'none';
object-src 'none'; frame-src 'none'; child-src 'none'; worker-src 'none'; manifest-src 'none';
base-uri 'none'; form-action 'none'
```

| Direktive | Wirkung | Bewertung |
|---|---|---|
| `script-src 'sha256-…'` | nur das eine App-Skript; Inline-Handler, injizierte `<script>`-Elemente, `javascript:`-URLs, `eval`, `new Function` und String-Timer sind blockiert | wirksam (T-15 in Chromium und WebKitGTK) |
| `default-src 'none'` + explizite `'none'`-Direktiven | keine Frames, Plugins, Worker, Manifeste, Schriften, Medien | wirksam |
| `connect-src 'none'` | kein `fetch`, XHR, WebSocket, `sendBeacon` | wirksam (T-15: `fetch` blockiert) |
| `img-src data:` (seit Review RT-P2) | nur eingebettete Bilder; **kein** Bildabruf aus dem Netz | Der Red-Team-Review zeigte, dass `https:` nach einer (inzwischen behobenen) Markup-Injektion als Abflusskanal für ein abgefangenes Passwort diente. Die Funktion „Logo per URL“ entfällt deshalb; Logos werden hochgeladen. |
| `style-src-elem 'sha256-…'` | nur das eine eigene `<style>`-Element | injizierte `<style>`-Elemente (CSS-Attributselektoren als Lesekanal) werden blockiert (T-37) |
| `style-src-attr 'unsafe-inline'` | `style`-Attribute erlaubt | **Restrisiko, gering:** Ohne `<style>`-Elemente und ohne Bildabrufe bleibt nur Layout-Manipulation. Ein Umbau ohne `style`-Attribute wäre ein Redesign der Darstellung. |
| `style-src 'unsafe-inline'` | nur Rückfall für Browser ohne CSP-3-Direktiven | Browser mit `style-src-elem`/`-attr` werten diese Direktive für Styles nicht aus |
| Navigation per injiziertem `<meta http-equiv="refresh">`, `<link rel="prefetch">` | per Meta-CSP nicht vollständig steuerbar | **Restrisiko:** setzt eine Markup-Injektion voraus; diese ist durch Escaping und die einheitliche Prüfung aller Ladewege (T-14, T-27) ausgeschlossen |
| `base-uri 'none'`, `form-action 'none'` | kein `<base>`-Hijack, keine Formular-Abflüsse | wirksam |
| `frame-ancestors` | per Meta-Tag nicht setzbar | bei `file://` ohne Bedeutung (kein Einbetten durch Fremdseiten) |
| `report-uri`/`report-to` | nicht gesetzt | es gibt keinen Server; Verletzungen erscheinen in der Konsole |

## Durchsetzung bei `file://`

| Browser | Ergebnis | Nachweis |
|---|---|---|
| Chromium 1243 (Playwright 1.63.0) | Meta-CSP wird durchgesetzt; Hash wird akzeptiert; alle Negativtests blockiert | T-15, T-16, T-17 |
| WebKitGTK 2.52.6 (MiniBrowser) | wie Chromium | T-15, T-16, T-17 |
| Firefox | **nicht getestet**: Download blockiert, kein apt-Paket; laut Spezifikation werden Meta-CSP und Hash-Quellen unterstützt | Prüfgrenze, siehe 23 |
| Safari (macOS) | **nicht getestet**: kein macOS verfügbar | Prüfgrenze |

`eval`-Probe: Werkzeuge wie Playwright `evaluate` und WebDriver `execute`
umgehen die CSP-Eval-Sperre absichtlich. T-15 prüft `eval` deshalb über eine
eigene Testseite mit **identischer** Richtlinie und gehashtem Seitenskript.
Ergebnis: `eval`, `new Function` und `setTimeout(String)` sind blockiert.

## Hash-Stabilität

- Jede Änderung am Skript braucht `node tools/build/csp.mjs --write`. Das
  prüfen CI (S-01) und das Release-Werkzeug.
- `.gitattributes` erzwingt `eol=lf` für `bcm-starter-kit.html`. Eine
  CRLF-Umwandlung würde den Hash brechen; das Programm startet dann nicht und
  zeigt den statischen Hinweis „konnte nicht gestartet werden“ (`#boot-fail`).
- GitHub-ZIP-Downloads liefern die gespeicherten LF-Bytes.
