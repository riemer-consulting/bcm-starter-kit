# 11 — Befundregister

Prüfgegenstand: BCM Starter Kit, Ausgangsstand **v2.4.1** (Commit `2ba9cb8`).
Korrekturstand: **v2.4.2** (dieser Commit). Prüfzeitraum: 14.12.2026.

Statuswerte: CONFIRMED / LIKELY / HYPOTHESIS / NOT TESTED / NOT APPLICABLE /
PASSED. Für behobene Befunde gilt zusätzlich der Behebungsstatus
**FIXED – VERIFIED** (Korrektur umgesetzt und erneut geprüft, Regel 20) bzw.
**OPEN**.

Schweregrade: P0 kritisch · P1 hoch · P2 mittel · P3 niedrig · P4 Hinweis.
CVSS-3.1-Werte nur, wo die Bewertung belastbar ist.

## Übersicht

| ID | Titel | Schwere | CVSS 3.1 | Nachweis | Behebung |
|---|---|---|---|---|---|
| SEC-XSS-01 | Stored XSS über Zeichenreferenzen in Inline-Handlern (Qualitätsprüfung „+ Maßnahme“) | **P1** | 8.1 | CONFIRMED | FIXED – VERIFIED |
| PRIV-01 | „Für Weitergabe bereinigen“ hinterlässt vollständigen Datenstand als Auto-Backup | **P2** | 5.5 | CONFIRMED | FIXED – VERIFIED |
| PRIV-02 | Externe Logo-URL aus Importdatei wirkt als Tracking-Pixel | P3 | 4.3 | CONFIRMED | FIXED – VERIFIED |
| SEC-CSV-01 | CSV-/Formel-Injection im Maßnahmen-Export | P3 | 5.4 | CONFIRMED | FIXED – VERIFIED |
| SEC-CSP-01 | Keine Content-Security-Policy | P3 | – | CONFIRMED | FIXED – VERIFIED (teilweise, siehe SEC-INL-01) |
| SEC-INL-01 | 175 Inline-Handler-Templates erzwingen `'unsafe-inline'` | P3 | – | CONFIRMED | OPEN (Vorschlag) |
| PRIV-03 | Arbeitsstand und 5 Auto-Backups unverschlüsselt im localStorage | P3 | – | CONFIRMED (Design, dokumentiert) | OPEN (Vorschlag) |
| OPS-01 | Private Vulnerability Reporting auf GitHub deaktiviert, SECURITY.md verweist darauf | P3 | – | CONFIRMED | OPEN (Einstellung durch Maintainer) |
| OPS-02 | Keine CI: Selbsttests und Browser-Regressionen laufen nicht automatisch | P3 | – | CONFIRMED | OPEN (Vorschlag) |
| SUP-01 | Keine Prüfsummen/Signatur für die ausgelieferte HTML-Datei | P4 | – | CONFIRMED | OPEN (Vorschlag) |
| SUP-02 | Testwerkzeug Playwright ungepinnt, kein SBOM | P4 | – | CONFIRMED | OPEN (Vorschlag) |
| SEC-URL-01 | Manuelle Logo-URL lädt bei jedem Start von Fremdserver (auch `http:`) | P4 | – | CONFIRMED (dokumentiert) | Akzeptiert, dokumentiert |
| DOC-01 | Benutzerhandbuch-PDF nicht auf 2.4.2 aktualisiert | P4 | – | CONFIRMED | OPEN |
| QA-01 | Code-Kommentar zum CSV-Export widersprach Verhalten/Handbuch | P4 | – | CONFIRMED | FIXED |
| PRIV-04 | Personennamen im Demo-Workbook (vermutlich fiktiv) | P4 | – | HYPOTHESIS | Bestätigung durch Maintainer |

Keine P0-Befunde. Der einzige P1-Befund ist behoben und verifiziert.

### Status nach v2.5.0 (Release Candidate 1)

| ID | Status v2.5.0 | Nachweis |
|---|---|---|
| SEC-INL-01 | **FIXED – VERIFIED**: keine Inline-Handler, CSP ohne `'unsafe-inline'` für Skripte | T-14, T-15, T-16, S-03 |
| PRIV-03 | **FIXED – VERIFIED**: Verschlüsselung at rest | T-03, T-04, T-26, 19 |
| OPS-01 | **OPEN**: Einstellung durch Maintainer, Anleitung in `ANLEITUNG_REPOSITORY_EINSTELLUNGEN.md` | – |
| OPS-02 | **FIXED** (Workflow vorhanden, lokal identisch ausgeführt); erster Lauf auf GitHub nach Push-Freigabe | 24, 27 |
| SUP-01 | **FIXED** (`SHA256SUMS`, Manifest, SBOM); Signatur vorbereitet, Schlüssel nicht veröffentlicht | 25 |
| SUP-02 | **FIXED – VERIFIED** (gepinnte Testwerkzeuge, SBOM) | 25 |
| SEC-URL-01 | **FIXED – VERIFIED**: Logos werden nicht mehr aus dem Netz geladen (`img-src data:`) | T-24, S-02 |
| DOC-01 | **FIXED – VERIFIED**: PDF neu, Aktualitätsprüfung S-10 | S-10 |
| PRIV-04 | **FIXED**: Namen durch „Beispielperson A–E (fiktiv)“ ersetzt, ohne Behauptung über die alten Namen | `examples/demo-workbook.json` |

Neue Befunde aus dem unabhängigen Review v2.5.0 (1 × P0, 5 × P1, 13 × P2,
mehrere P3/P4) sind in [26_INDEPENDENT_REVIEW_V250.md](26_INDEPENDENT_REVIEW_V250.md)
beschrieben und im CSV (12) mit Status geführt. Alle P0–P2 sind behoben und
durch automatisierte Tests abgesichert; offen bleiben nur organisatorische
Punkte (OPS-01, Signaturschlüssel, CI-Lauf auf GitHub).

---

## SEC-XSS-01 — Stored XSS über Zeichenreferenzen in Inline-Handlern

| Feld | Inhalt |
|---|---|
| Kategorie | Injection / Cross-Site-Scripting (CWE-79, CWE-116); OWASP A03:2021; ASVS 5.3.3 |
| Rolle | A Security Researcher, B Ethical Hacker, C Adversarial |
| Schwere | **P1** — CVSS 3.1 **8.1** `AV:N/AC:L/PR:N/UI:R/S:U/C:H/I:H/A:N` |
| Komponente | `bcm-starter-kit.html`, `safeJsString()` (v2.4.1 Z. 3424), Aufrufer `qualityRow()` (Z. 8739) und `App.qualityFindingToMassnahme()` (Z. 8697) |
| Beschreibung | `safeJsString()` maskierte `\`, `'` und `"`, ließ aber `&` unverändert. Inline-Handler werden zweimal geparst: Der HTML-Parser dekodiert Zeichenreferenzen im Attributwert (`&#39;`, `&apos;`, `&#x27;` → `'`), erst danach parst die JS-Engine. Ein so kodierter Apostroph umgeht daher das Escaping und beendet das String-Literal. |
| Ursache | Kontextfehler: Escaping für den JS-Kontext ohne Berücksichtigung des umgebenden HTML-Attributkontexts. IDs waren durch `SAFE_ENTITY_ID_RE` geschützt, Freitext in Befundtexten nicht. |
| Erwartet | Beliebiger Text kommt nach HTML- und JS-Parsen unverändert als String an. |
| Tatsächlich | Ressourcenname `X&#39;);window.__xss=(window.__xss\|\|0)+1;//` → Handler `App.qualityFindingToMassnahme('C7','','Single Point of Failure "X');window.__xss=…;//" …')` → Code wird ausgeführt. |
| Reproduktion (sicher) | Synthetisches Demo-Workbook, Ressource als SPOF ohne Alternative, Name = Payload mit harmlosem Marker; Import über „JSON-Datei importieren“, Qualitätsprüfung öffnen, „+ Maßnahme“ in Zeile C7 klicken → `window.__xss = 1`. Varianten `&#39;` und `&apos;` bestätigt. Betroffene Regeln: C7, Q10 (Ressourcennamen); C9 (Prozessnamen) nach Code-Pfad gleich betroffen (nicht separat dynamisch ausgelöst). |
| Auswirkung | Wer eine präparierte Workbook-Datei weitergibt (E-Mail, Ablage, Berater), kann beim Empfänger nach einem Klick beliebiges JavaScript im Kontext der Datei ausführen: alle lokal gespeicherten Workbooks und Sicherungen lesen oder verändern und (ohne CSP) per Bild-Request oder Navigation abfließen lassen. Bei `file://` teilen sich je nach Browser alle lokalen HTML-Dateien den Ursprung. |
| Anforderung | OWASP ASVS 5.3.3 (kontextbezogenes Output-Encoding), CWE-116 |
| Behebung (umgesetzt) | `safeJsString()` kodiert `& < > " ' \` =` als `\xNN` sowie U+2028/2029 als `\uNNNN`. Diese Sequenzen enthalten keine für HTML bedeutsamen Zeichen und ergeben in JS exakt das Originalzeichen. Kein Funktionsverlust. |
| Alternative | Umstellung der Inline-Handler auf `data-*`-Attribute + Event-Delegation (siehe SEC-INL-01). |
| Aufwand | Fix: 0,25 PT (erledigt) |
| Abnahmekriterium | Kein Payload aus `{&#39;, &apos;, &#x27;, &#92;&#39;, &quot;, ', ", <img…>}` führt Code aus; Sonderzeichen erscheinen unverändert im Maßnahmentitel. |
| Regressionstest | Selbsttest „safeJsString: Zeichenreferenzen … brechen nicht aus Inline-Handlern aus“ (kritisch); `test/regression-security.mjs` (SEC-XSS-01); `audit/evidence/fuzz-inline-handlers.cjs` (1.962 Handler in allen Ansichten). |
| Verifikation | **FIXED – VERIFIED**: v2.4.2 0 Treffer / v2.4.1 Treffer reproduzierbar (siehe 13_TEST_EVIDENCE). |

## PRIV-01 — „Für Weitergabe bereinigen“ hinterlässt den Datenstand

| Feld | Inhalt |
|---|---|
| Kategorie | Datenschutz / unvollständige Löschung (CWE-459, CWE-212); DSGVO Art. 5 Abs. 1 lit. c/f, Art. 25; LINDDUN „Unawareness / Non-compliance“ |
| Rolle | E Privacy, C Adversarial |
| Schwere | **P2** — CVSS 3.1 **5.5** `AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N` |
| Komponente | `App.handoffCleanOnly()` |
| Beschreibung | Die Funktion legte unmittelbar vor dem Löschen mit `backupOrConfirmDestructive('cleanup', …)` eine automatische Sicherung des vollständigen Datenstands an und entfernte nur `bcm_workbook_v1` und die Lizenzbestätigung. Die fünf Auto-Backup-Slots und Recovery-Snapshots blieben erhalten. Meldung an den Nutzer: „Lokaler Stand wurde vollständig bereinigt.“ |
| Erwartet | Laut Dialog „leert den lokalen Speicher vollständig … nicht rückgängig zu machen“ und Handbuch Kap. 28: keine Workbook-Daten mehr im Browser. |
| Tatsächlich | Synthetischer Marker nach Bereinigung in `bcm_autobackup_2` vorhanden; Daten über „Wiederherstellung und Sicherungen“ wiederherstellbar. |
| Auswirkung | Wer einen Rechner oder ein Browserprofil weitergibt bzw. auf einem geteilten Gerät bereinigt, hinterlässt den vollständigen BCM-Datenstand (inkl. personenbezogener Kontaktdaten, Dienstleister, Schwachstellen) für die nächste Person. |
| Behebung (umgesetzt) | Phase-8-Nachbesserung: Andere offene Tabs werden per Signal zum Neuladen gebracht, damit sie die Daten nicht zurückschreiben. Neue Funktion `purgeAllLocalWorkbookData()` entfernt Arbeitsstand, Lizenzbestätigung, alle `bcm_autobackup_*` und `bcm_workbook_recovery_*`. Keine automatische Sicherung mehr auf diesem Weg; die Sicherung leistet bewusst die Option „Erst als JSON sichern, dann bereinigen“. Bestätigungstext nennt jetzt Sicherungen ausdrücklich. |
| Funktionsänderung | Ja, bewusst: Das Sicherheitsnetz „Auto-Backup vor Bereinigung“ entfällt, weil es dem Zweck der Funktion widerspricht. Doku (Kap. 28, data-storage-and-privacy.md) angepasst. |
| Aufwand | 0,25 PT (erledigt) |
| Abnahmekriterium | Nach „Nur bereinigen“ enthält kein localStorage-Eintrag den Marker; keine `bcm_autobackup_*`/`bcm_workbook_recovery_*`-Schlüssel. |
| Regressionstest | `test/regression-security.mjs` (PRIV-01) |
| Verifikation | **FIXED – VERIFIED** |

## PRIV-02 — Externe Logo-URL aus Importdatei als Tracking-Pixel

| Feld | Inhalt |
|---|---|
| Kategorie | Datenschutz / ungewollte Netzwerkverbindung (CWE-359); LINDDUN „Linkability / Identifiability“ |
| Rolle | E Privacy, D Red Team |
| Schwere | P3 — CVSS 3.1 **4.3** `AV:N/AC:L/PR:N/UI:R/S:U/C:L/I:N/A:N` |
| Komponente | `normalizeMetaForImport()`; Render in Sidebar/PDF (`m.logoUrl`) |
| Beschreibung | `meta.logoUrl` wurde aus Importdateien übernommen, wenn `safeUrl()` sie erlaubte (`https:`/`http:`). Ist kein eingebettetes Logo vorhanden, lädt die Seite bei jedem Start das Bild vom genannten Server. |
| Nachweis | Import einer Datei mit `logoUrl: https://tracker.example.com/pixel.png?id=opfer1` → Request an diese URL bei Import und Neustart (Requests im Test abgefangen, nichts verließ das System). |
| Auswirkung | Absender einer Datei erfährt Öffnungszeitpunkte und IP-Adresse des Empfängers. Widerspricht der Doku-Zusage „no network requests“. |
| Behebung (umgesetzt) | Externe Logo-URL wird beim Import und bei „Version wiederherstellen“ verworfen, mit Hinweis — außer sie entspricht der in diesem Browser bereits eingetragenen eigenen URL. Eingebettetes Logo bleibt. Doku angepasst. Nachgebessert nach Phase-8-Review (Umgehung über Versionssnapshot, Funktionsverlust der eigenen URL), siehe 13 E-13. |
| Funktionsänderung | Gering: Logo-URL wandert nicht mehr mit der Datei. |
| Regressionstest | Selbsttest „Import: externe Logo-URL wird nicht übernommen …“; `test/regression-security.mjs` (PRIV-02) |
| Verifikation | **FIXED – VERIFIED** (0 externe Requests) |

## SEC-CSV-01 — CSV-/Formel-Injection

| Feld | Inhalt |
|---|---|
| Kategorie | CWE-1236; OWASP WSTG-INPV (CSV Injection) |
| Rolle | B Ethical Hacker |
| Schwere | P3 — CVSS 3.1 **5.4** `AV:N/AC:L/PR:N/UI:R/S:U/C:L/I:L/A:N`; trotz mittlerem CVSS als P3 eingestuft, da die Ausnutzung das Öffnen in einer Tabellenkalkulation und meist das Bestätigen von Sicherheitswarnungen voraussetzt |
| Komponente | `App.exportMassnahmenCsv()` |
| Beschreibung | Zellen wurden nur gequotet. Ein Maßnahmentitel `=HYPERLINK("https://…";"Klick")` oder `@SUM(…)` wird von Excel/LibreOffice als Formel ausgewertet. Titel können aus Importdateien oder Qualitätsbefunden stammen. |
| Behebung (umgesetzt) | `csvNeutralizeFormula()` stellt Werten mit führendem `= + - @ Tab CR` ein Apostroph voran (OWASP-Empfehlung). |
| Regressionstest | Selbsttest „CSV-Export: Formel-Präfixe …“; `test/regression-security.mjs` (SEC-CSV-01) |
| Verifikation | **FIXED – VERIFIED** |

## SEC-CSP-01 — Keine Content-Security-Policy

| Feld | Inhalt |
|---|---|
| Kategorie | Security Misconfiguration (OWASP A05:2021), ASVS 14.4.3 |
| Schwere | P3 (Defense-in-Depth) |
| Beschreibung | Ohne CSP hätte jeder Escaping-Fehler (wie SEC-XSS-01) uneingeschränkten Netzwerkzugriff per `fetch`, Nachladen fremder Skripte, Formular-Posts usw. ermöglicht. |
| Behebung (umgesetzt) | Meta-CSP: `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: https: http:; connect-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; base-uri 'none'; form-action 'none'` u. a. |
| Restrisiko | `'unsafe-inline'` bleibt nötig (SEC-INL-01). `img-src https:` (für manuelle Logo-URL) und Top-Level-Navigation bleiben als Abflusskanäle bei einer künftigen XSS bestehen. `frame-ancestors` ist per Meta-Tag nicht setzbar (bei `file://` ohne Relevanz). |
| Verifikation | **FIXED – VERIFIED**: alle Ansichten, Druck, Workshop, Verschlüsselung und 135 Selbsttests ohne CSP-Verletzung; `fetch()` nach extern blockiert. Nur in Chromium geprüft. |

## SEC-INL-01 — Inline-Handler erzwingen `'unsafe-inline'`

| Feld | Inhalt |
|---|---|
| Kategorie | Architektur / Defense-in-Depth (ASVS 14.4.3) |
| Schwere | P3 |
| Beschreibung | Die UI wird über String-Konkatenation mit 175 `onclick=`/`oninput=`-Templates erzeugt. Jede neue Stelle muss korrekt `safeJsString()` verwenden; eine strikte CSP ohne `'unsafe-inline'` ist so nicht möglich. |
| Vorschlag | Schrittweise Umstellung auf `data-action`/`data-args` + eine zentrale Event-Delegation; danach CSP `script-src 'sha256-…'` (Hash des einen App-Skripts). Der vorhandene Helfer `createElement()` (P6) ist bereits dafür vorgesehen. |
| Alternative | Lint-Regel/Selbsttest, der alle Handler-Templates auf `safeJsString()` prüft (geringerer Aufwand, geringerer Schutz). |
| Aufwand | 6–10 PT inkl. Regressionstests |
| Status | OPEN — keine einfache Änderung, daher nur Vorschlag (Auftrag: „Vorschläge, wenn es keine einfachen Dinge sind“). |

## PRIV-03 — Unverschlüsselte Speicherung im Browser

| Feld | Inhalt |
|---|---|
| Kategorie | Data at Rest (CWE-312); DSGVO Art. 32 |
| Schwere | P3 |
| Beschreibung | Arbeitsstand, Versionshistorie und bis zu 5 Auto-Backups liegen im Klartext im localStorage. Das ist dokumentiert (data-storage-and-privacy.md, SECURITY.md) und designbedingt. Verschärfend: Chromium teilt den localStorage zwischen **allen** lokal per `file://` geöffneten HTML-Dateien (nachgewiesen, 13_TEST_EVIDENCE E-12). Eine fremde lokale HTML-Datei kann den Stand also lesen. |
| Sofortmaßnahme (Doku) | Empfehlung, keine HTML-Dateien unbekannter Herkunft im selben Browserprofil zu öffnen bzw. das Kit über einen lokalen Webserver (eigener Ursprung) zu betreiben. |
| Vorschlag | Optionaler „Tresor-Modus“: localStorage-Inhalt mit sitzungsbezogenem Passwort (vorhandene AES-GCM/PBKDF2-Funktionen) verschlüsseln; Sperre bei Inaktivität. |
| Aufwand | 5–8 PT |
| Status | OPEN, als Restrisiko dokumentiert. Bewertung je Einsatzumgebung durch Datenschutz/Informationssicherheit. |

## OPS-01 — Private Vulnerability Reporting deaktiviert

| Feld | Inhalt |
|---|---|
| Schwere | P3 |
| Nachweis | `GET /repos/riemer-consulting/bcm-starter-kit/private-vulnerability-reporting` → `{"enabled":false}`. SECURITY.md nennt diesen Weg („if enabled“). |
| Behebung | GitHub → Settings → Code security → „Private vulnerability reporting“ aktivieren (Maintainer, 5 Minuten). Kein Code-Eingriff möglich. |

## OPS-02 — Keine CI

| Feld | Inhalt |
|---|---|
| Schwere | P3 |
| Nachweis | Kein `.github/`-Verzeichnis; Branch-Protection per API nicht lesbar (HTTP 403, NOT TESTED). |
| Vorschlag | GitHub-Actions-Workflow: `node test/regression-chrome-startup.mjs` und `node test/regression-security.mjs` bei jedem Push/PR; Branch-Protection für `main`. |
| Aufwand | 0,5–1 PT |

## SUP-01 — Keine Integritätsnachweise für Releases

P4. Nutzer laden die HTML-Datei als ZIP vom Branch `main`. Es gibt keine
SHA-256-Prüfsummen, signierten Tags oder Release-Artefakte. Vorschlag:
GitHub-Release je Version mit `bcm-starter-kit.html` + `SHA256SUMS`;
Prüfsumme im README. Aufwand 0,5 PT.

## SUP-02 — Ungepinntes Testwerkzeug, kein SBOM

P4. Die App hat **keine** Laufzeitabhängigkeiten (geprüft: keine externen
Skripte, keine Imports). Die Testanleitung installiert `playwright` ohne
Versionsbindung. Vorschlag: Version pinnen (`playwright@1.x.y`), minimales
CycloneDX-SBOM („keine Komponenten“) zum Release legen. Aufwand 0,25 PT.

## SEC-URL-01 — Manuelle Logo-URL

P4. Eine in den Einstellungen bewusst eingetragene Logo-URL wird bei jedem
Start geladen, auch über unverschlüsseltes `http:`. Bewusste Funktion, jetzt
in data-storage-and-privacy.md dokumentiert. Empfehlung: Logo hochladen statt
URL; mittelfristig `http:` nicht mehr zulassen.

## DOC-01 — Handbuch-PDF veraltet

P4. `docs/BCM-Starter-Kit_Benutzerhandbuch.pdf` entspricht dem Stand vor
2.4.2 (Kapitel 28 zur Bereinigung). Markdown-Quellen sind aktualisiert; das
PDF muss mit dem bestehenden Erzeugungsweg neu gebaut werden.

## QA-01 — Code-Kommentar CSV-Export

P4, FIXED. JSDoc sprach vom „gefilterten“ Katalog; Code und Handbuch
(Kap. 15: „enthält immer alle Maßnahmen“) exportieren alle. Kommentar
korrigiert.

## PRIV-04 — Namen im Demo-Workbook

P4, HYPOTHESIS. `examples/demo-workbook.json` enthält Personennamen
(z. B. als Verantwortliche) sowie den Projektautor als `originalAuthor`.
Die Namen wirken fiktiv; das kann im Audit nicht verifiziert werden.
Maintainer bestätigt, dass keine realen Personen (insbesondere keine
Beschäftigten) enthalten sind, oder ersetzt sie durch eindeutig fiktive
Platzhalter.
