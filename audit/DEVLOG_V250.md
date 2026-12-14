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
