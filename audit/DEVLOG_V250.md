# Entwicklungs- und Prüfprotokoll v2.5.0 (Release Candidate)

Fortlaufendes Protokoll gemäß Entwicklungsauftrag „BCM Starter Kit v2.5.0 –
Security & Privacy Hardened Release“. Einträge in chronologischer
Reihenfolge, jeweils mit Nachweis.

## Schritt 0 — Bestandsaufnahme und Sicherung (14.12.2026)

| Prüfung | Ergebnis |
|---|---|
| Arbeitsbaum sauber | ja (`git status` leer) |
| `HEAD` = `origin/main` | ja, `0d1629f` (Audit-Endstand v2.4.2) |
| `APP_VERSION` | `2.4.2` |
| SHA-256 `bcm-starter-kit.html` | `8b9c9156d1c896f945110e5e53a25a703f4bb25c07e2d566b8802b5f118485f3` |
| Abgleich mit Audit-Endstand | Commit, Version und Dateien entsprechen `audit/00`–`17` |
| Sicherung | lokales Tag `baseline-v2.4.2-audit` (nicht veröffentlicht) und Git-Bundle des Ausgangsstands außerhalb des Repositorys |
| Entwicklungsbranch | `release/v2.5.0-rc` (lokal, kein Push) |
| Werkzeuge | Node 22.23.5, Playwright 1.63.0 mit Chromium 1243 (vorinstalliert), pandoc, poppler-utils; Firefox und WebKit nicht vorinstalliert |

### Inventar Inline-Handler (v2.4.2)

- **264 Vorkommen** in Templates und statischem Markup, verteilt auf diese Ereignistypen:

  | Ereignis | Anzahl |
  |---|---|
  | `click` | 178 |
  | `change` | 74 |
  | `input` | 6 |
  | `blur` | 2 |
  | `focus` | 2 |
  | `error` | 1 |
  | `mouseover` | 1 |

  Davon stehen 4 in Selbsttest-Payloads und sind keine Produktfunktion.
- **4 indirekte Handler**, die als Code-String übergeben werden: `choiceCard(onclickJs)`, `statCard(onclick)`, Suchtreffer (`r.action`) und Kennzahlen-Kacheln.
- **Sonderformen:** Mehrfachanweisungen (`App.closeOverlay();go(...)`), Zuweisungen (`App._sidebarProcsExpanded=true;render()`, `App.pdfOption=...`, `App.timelineFilter.prozessId=...`, Workshop-Prozesswahl, Moderatornotiz), `return false` an Links, `this.style.display='none'` als `onerror` am Logo.
- Die Audit-Zahl „175“ zählte nur `onclick="`-Templates. Die Zahl „1.962“ zählte Laufzeitinstanzen im Demo-Workbook.

### Inventar Speicher (v2.4.2)

| Speicherort | Schlüssel | Inhalt | Klartext? |
|---|---|---|---|
| localStorage | `bcm_workbook_v1` | vollständiger Arbeitsstand inkl. Versions-Snapshots und Logo | ja |
| localStorage | `bcm_autobackup_1…5` | bis zu 5 Vollkopien | ja |
| localStorage | `bcm_workbook_recovery_<ts>` | Rohdaten nicht ladbarer Stände | ja |
| localStorage | `bcm_terms_ack_v2.0` | Lizenzbestätigung (`'1'`) | ja (nicht sensibel) |
| localStorage | `bcm_purge_signal` | kurzlebiges Signal, sofort entfernt | – |
| IndexedDB | `bcm_workbook_handles` | FileSystemFileHandle der verknüpften Datei | Dateiname sichtbar |
| sessionStorage | – | nicht verwendet | – |
| Arbeitsspeicher | `STATE`, Moderatornotiz | Laufzeit | – |
| Datei (vom Nutzer gewählt) | verknüpfte Datei, Exporte | JSON bzw. verschlüsselter Export | je nach Funktion |

## Implementierungsplan (Abhängigkeiten)

1. **AP1 Handler-Umstellung:** Grundlage für eine strikte CSP. Neue UI-Elemente aus AP2 entstehen direkt im neuen Muster.
2. **AP2 Verschlüsselte Speicherung:** Speicherschicht, Einrichtung, Entsperren, Sperre, Migration, Tabs, Bereinigung.
3. **CSP** mit Skript-Hash, Build- und Prüfwerkzeug. Das braucht den finalen Skriptinhalt und folgt deshalb nach AP1/AP2, wird aber laufend mitgezogen.
4. **AP3/AP5 Tests** (Testmatrix, Browser-Matrix) und CI-Workflow.
5. **AP4 Release-Werkzeuge** (ZIP, `SHA256SUMS`, Manifest, SBOM).
6. **AP6/AP7 Dokumentation**, Handbuch-PDF und offene Audit-Punkte.
7. **Unabhängiges Review**, Nachbesserung, abschließende Regression, Health Score und Release-Candidate-Entscheidung.

## Schritt 1 — AP1 Umstellung der Event-Handler

**Vorgehen**
- Ein Transformationsskript zerlegt jedes Handler-Template im Quelltext in Literal- und Ausdrucksteile, parst den Aufruf und ersetzt ihn durch `act(evt, fn, …args)` bzw. `actSeq(evt, [[fn, …], …])`. Das Skript selbst ist nicht Teil des Produkts.
- Ergebnis: 247 Templates automatisch, 43 Aufrufstellen von Hilfsfunktionen (`choiceCard`, `quickAction`, `statTile`, `kpiTile`) und 14 Sonderfälle manuell umgestellt.
- Sonderfälle mit Zuweisungen bzw. Anweisungsfolgen wurden zu benannten Methoden:
  - `App.setSidebarProcsExpanded`
  - `App.openTimelineForProcess`
  - `App.generatePdfWithOption`
  - `App.workshopSelectProcess`
  - `App.closeModeratorNotiz`
  - globales `hideElement` als Fehlerhandler am Logo
- Infrastruktur:
  - `ARG_VALUE`, `ARG_CHECKED` und `ARG_EL` als Platzhalter;
  - `resolveAction()` mit Positivliste: eigene App-Methoden plus 8 globale Funktionen;
  - `dispatchAction()`;
  - `bindActionDelegation()`, genau einmal registriert über ein Flag.
- `safeJsString()` entfällt, weil es keinen JS-Kontext für Nutzdaten mehr gibt.
- Selbsttests ersetzt bzw. angepasst: `act()`-Roundtrip mit 9 Payloads, Positivliste, Deep Links, Barrierefreiheit.

**Nachweise**

| Prüfung | Ergebnis |
|---|---|
| `node --check` des App-Skripts | OK |
| Integrierte Selbstprüfung | 136/136 |
| Crawler (18 Kontexte): Klicks auf alle Elemente mit `data-on-click`, ohne destruktive Aktionen | 868 Klicks, 235 `change`/`input`-Ereignisse, **0 Fehler**, 0 nicht freigegebene Aktionen, **0 `on*`-Attribute im DOM** |
| Anzahl bedienbarer Elemente je Kontext, v2.4.2 vs. v2.5.0 (19 Kontexte inkl. GF-Ansicht) | **identisch**, 0 Abweichungen |
| Semantischer Vergleich aller 1.064 Handler-Instanzen; alt nach Dekodierung, neu aus JSON in Aufrufschreibweise rückübersetzt | **0 Abweichungen** |

## Schritt 2 — CSP mit Skript-Hash

- Werkzeug `tools/build/csp.mjs` (`--write`/`--check`/`--print`) als einzige
  Quelle der Richtlinie.
- Startfehler-Hinweis `#boot-fail`.
- `.gitattributes` mit `eol=lf` für die HTML-Datei. Die ursprüngliche
  `.gitattributes` war versehentlich überschrieben, wurde wiederhergestellt
  und nur ergänzt.
- Nachweis:
  - Inline-Handler, injizierte Skripte, `javascript:`, `fetch` und `http:`-Bilder sind blockiert.
  - Die App läuft ohne CSP-Verletzungen.
  - `eval` meldete über Playwright zunächst „ausgeführt“. Das ist ein Werkzeugartefakt (DevTools-Protokoll), deshalb wurde eine eigene Probeseite mit identischer Richtlinie angelegt (T-15).

## Schritt 3 — AP2 Verschlüsselte Speicherung

- **Kern:**
  - `SecureStore` mit Klartext-Spiegel im Arbeitsspeicher und geordneter Schreibwarteschlange;
  - Umschlagformat mit AAD;
  - Tresor-Datensatz mit umhülltem DEK.
- **Bedienung:**
  - Einrichtung, Migration, Entsperren mit Verzögerung, Sperren mit Signal an alle Tabs;
  - automatische Sperre, Passwortwechsel mit Gegenprobe;
  - „Passwort vergessen“, Quarantäne.
- **Integration:**
  - `loadState` → `loadStateFromRaw`; Start immer gesperrt;
  - Backups, Recovery und Einstellungen verschlüsselt;
  - zerstörende Aktionen warten auf die Sicherung;
  - Tab-Abgleich über entschlüsselte Ereignisse;
  - Übernahme von Klartext paralleler Altversionen;
  - Bereinigung inklusive Schlüsseldaten;
  - Exporte gekennzeichnet.
- **Nachträgliche Härtung beim Testentwurf:** Im gesperrten Zustand ist nur noch eine Positivliste von Aktionen ausführbar; Exporte, CSV und PDF sind gesperrt.
- **Nachweise:**
  - Durchlauf mit Einrichtung, Speicherung, Neuladen, falschem und richtigem Passwort, Sperren: kein Klartext im Speicher.
  - Migration mit echten v2.4.2-Daten (alte Datei im selben Profil): Daten vollständig übernommen, Platzhalter gesetzt, Altversion zeigt den Hinweis.
  - Paralleles Klartext-Schreiben der Altversion wird übernommen.
  - Abbruch und Fortsetzung ohne Verlust.

## Schritt 4 — Testsuite, Browser, CI, Release-Werkzeuge

- **Firefox und Playwright-WebKit nicht installierbar:** `cdn.playwright.dev`,
  `playwright.download.prss.microsoft.com` und `packages.mozilla.org` liefern
  HTTP 403 (Netzwerkrichtlinie), Ubuntu-Firefox gibt es nur als Snap.
  **Ersatz:** WebKitGTK 2.52.6 (`webkit2gtk-driver`, MiniBrowser) aus Ubuntu-Paketen,
  angesteuert über einen eigenen, abhängigkeitsfreien WebDriver-Client
  (`test/lib/webdriver-mini.mjs`).
- **Ergebnisse:**
  - Suite: Chromium 25/25, WebKitGTK 17/17 (übrige nicht anwendbar).
  - Start-Regression: 6/6.
  - Statische Prüfungen: 9/9.
  - Release-Verifikation: OK.
- **Testdesign-Fehler, korrigiert:**
  - T-15 hatte die absichtlich provozierten CSP-Konsolenmeldungen als Seitenfehler gewertet.
  - Die Release-Inhaltsprüfung schlug auf einen Selbsttest-Marker `SYNTH-` in der App an; der Marker wurde in `SELBSTTEST-` umbenannt.

## Schritt 5 — Dokumentation und PDF

- Version 2.5.0.
- Handbuch:
  - neue Kapitel 33 und 34;
  - Kapitel 2/4/25/26/28/31 angepasst;
  - 4 neue bzw. aktualisierte Screenshots.
- Das PDF wird über `tools/docs/build-handbook-pdf.mjs` erzeugt (pandoc + Chromium): 91 Seiten, getaggt, mit Lesezeichen.
- PDF geprüft:
  - Titelseite Version 2.5.0;
  - Inhaltsverzeichnis mit 34 Kapiteln;
  - Kapitel 33/34 enthalten;
  - 17 Bilder;
  - Stichprobe einer Seite visuell lesbar.
- **Beim Screenshot gefundene UI-Mängel (behoben):**
  - Passwortfelder ohne Stil, weil `type=password` in der Formularregel fehlte; das betraf schon in v2.4.x den verschlüsselten Export.
  - Das Suchfeld wurde durch den neuen Sperren-Knopf gestaucht; die Knopfleiste bricht jetzt um.
- Demo-Workbook: Fünf Personennamen, deren Fiktionalität nicht nachweisbar war, sind durch „Beispielperson A–E (fiktiv)“ ersetzt; die Daten sind als synthetisch gekennzeichnet.
- Verbleibende Screenshot-Grenze: Ältere Handbuch-Screenshots (Dashboard, Prozessakte usw.) zeigen die Kopfleiste noch ohne „Sperren“-Knopf; inhaltlich sind sie unverändert gültig.

## Schritt 6 — Unabhängiger Review (erste Runde) und Nachbesserung

- Vier getrennte Prüfinstanzen (Krypto/Datenschutz, Red Team,
  Engineering/QA, DevSecOps), jeweils ohne die Schlussfolgerungen der
  Entwicklung. Ergebnis und Zuordnung: `audit/26_INDEPENDENT_REVIEW_V250.md`.
- **Wichtigste Erkenntnis:** Die Kryptografie war korrekt, die Logik darum
  nicht. Ein nicht authentifiziertes Klartextfeld (`migration:"pending"`)
  erlaubte einer fremden Datei, Arbeitsstand und Sicherungen zu ersetzen. In
  Verbindung mit unmaskierten Statuswerten entstand eine Kette bis zum
  Abgreifen des Passworts (P0). Die eigenen 25 Szenarien hatten das nicht
  erfasst, weil sie den Speicher nur lesend aus Sicht der Fremddatei prüften.
- **Korrekturen (Commit `07a9413`):** verschlüsselter Tresorzustand,
  Klartext nie als Arbeitsstand, eine Prüfung für alle Ladewege,
  Maskierung, Schlüsselrotation beim Passwortwechsel, Erkennung von
  Löschungen, Vergleichen-und-Löschen, Sperren nur nach erfolgreichem
  Speichern, Overlays beim Sperren schließen, authentifizierte Signale,
  strengere CSP (`img-src data:`, `style-src-elem`), Import-Doppelklick,
  Sicherungsfehler, Release-Werkzeug aus Git-Stand.
- **Funktionsänderung:** Logo per Internetadresse entfällt (CSP-Abflusskanal);
  Hochladen bleibt; vorhandene Adressen bleiben als Text erhalten.
- **Nachtests:** T-24 angepasst, T-26 bis T-37 neu, S-02/S-03 verschärft,
  S-10 neu (PDF-Aktualität), Startup-Regression um den Neustart aus dem
  verschlüsselten Bestand und um Konsolenfehler erweitert, zwei neue
  Selbsttests.
- **Testdesign-Fehler, korrigiert:** T-04 hing vom Zeitpunkt ab, zu dem
  Chromium Schreibvorgänge prozessübergreifend sichtbar macht (bis zu drei
  Versuche); Kennungen in Dialogüberschriften werden von `openModal`
  überschrieben (Markierung jetzt über `data-notice`); zwei absichtliche
  XSS-Testzeichenketten der Selbstprüfung lösten die verschärfte S-03 aus
  (Zeichenkette geteilt).

## Schritt 7 — Zweiter Prüfdurchlauf, Schlussregression, Release Candidate

- Zweiter, getrennter Prüfdurchlauf gegen `07a9413`: XSS-, CSP- und
  Sperrkorrekturen halten. In der Tresorlogik fanden sich vier neue Mängel:
  zurückspielbarer Umstellungszustand (N1, P1), Meldung bei gelöschtem
  Zustandseintrag unterdrückbar (N2), Entsperren während eines
  Passwortwechsels in einem anderen Tab (N3), falsche Fehlermeldung nach dem
  Wechsel (N4). Hinzu kommt ein kleiner Selbsttest-Mangel (N6). Alle sind
  behoben, mit den Tests T-38 bis T-40 (`96c318b`).
- Screenshots 10 und 15 sowie das Handbuch-PDF wurden neu erzeugt (92 Seiten,
  getaggt, 16 Abbildungen). Das Datum ist über `SOURCE_DATE_EPOCH` festgelegt.
- Der erste Gesamtlauf schlug in drei Schritten fehl: Testwarten (Startup,
  T-36) und ein `SYNTH-`-Marker im Selbsttest. Nach der Korrektur (`b9cb1e1`)
  ist der Gesamtlauf vollständig bestanden:
  - statische Prüfungen 10/10;
  - Startup 6/6;
  - Chromium 40/40;
  - WebKitGTK 29/29;
  - Selbsttests 142/142;
  - Release-Verifikation.
- RC1 lokal gebaut, lokaler Tag `v2.5.0-rc1`. Nichts gepusht oder
  veröffentlicht. Prüfsummen stehen in `27`.
