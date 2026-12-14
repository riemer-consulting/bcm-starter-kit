# 01 — Scope, Methodik und Einschränkungen

## Auftrag

MASTER-AUDIT des **BCM Starter Kit** unter Sicherheits-, Datenschutz-,
Architektur- und Resilienzgesichtspunkten. Anlass: Das Repository
`riemer-consulting/bcm-starter-kit` ist öffentlich. Der Auftraggeber hat
ausdrücklich verlangt, gefundene Schwachstellen zu beheben, sofern das ohne
Funktionsänderung oder mit einem sauberen Neubau der Funktion möglich ist,
und für alles Größere Vorschläge zu machen.

## Im Scope

| Komponente | Umfang |
|---|---|
| `bcm-starter-kit.html` (v2.4.1, 11.600 Zeilen, ca. 800 KB) | statisch (Senken, Escaping, Import, Krypto, Speicher, Export) und dynamisch (Chromium, `file://`) |
| `examples/demo-workbook.json` | Datenschutz (Personenbezug), Testbasis |
| `test/regression-chrome-startup.mjs` | ausgeführt |
| `start.sh`, `start.bat` | statisch |
| Dokumentation (`README`, `SECURITY.md`, `docs/`) | Abgleich Doku ↔ Implementierung |
| Öffentliches Repository | Geheimnisse (Arbeitsbaum und Historie), personenbezogene Daten, GitHub-Sicherheitseinstellungen (soweit per API lesbar) |

## Nicht im Scope

| Komponente | Begründung |
|---|---|
| `tabletop-regie/` (Node/Express) | eigenständige Anwendung, in den QA-Zyklen 1–5 separat sicherheitsgeprüft (`docs/final-qa/`). Nur die repositoryweiten Aspekte (Geheimnisse, Personenbezug) sind hier mitgeprüft. |
| Browser-Engines selbst, Betriebssystem, Netzlaufwerke | außerhalb der Anwendung |
| Organisatorische Prozesse der Anwender (BCM-Governance) | kein Gegenstand eines Software-Audits |
| KI-Funktionen (AI-01) | **NOT APPLICABLE** — die Anwendung enthält keine KI-Komponenten |

## Methodik

Die Prüfung folgte den Phasen 0–8 des Auftrags:
- Scope;
- Discovery;
- Bedrohungsmodell (STRIDE und LINDDUN);
- statische Prüfung;
- dynamische Prüfung;
- Resilienz;
- Rollen-Gegenprüfung;
- Konsolidierung;
- abschließende unabhängige Prüfung der Korrekturen.

Die Rollen A–H sind in 03, 04 und 16 den einzelnen Prüfungen zugeordnet.

Werkzeuge:
- **Abfang externer Requests:** Playwright mit dem vorinstallierten Chromium. Es wurde kein Werkzeug ins Repository installiert.
- **Statische Analyse:** Node.js (`node --check`), ripgrep und grep.
- **Repository-Einstellungen:** GitHub-REST-API, nur lesend.

## Abweichung von Arbeitsregel 10 („keinen produktiven Quellcode verändern“)

Der Auftrag verlangt zugleich ein Audit nach den Arbeitsregeln und die
Behebung der gefundenen Mängel. Aufgelöst wurde das so:
1. Alle Befunde wurden zuerst am unveränderten Stand v2.4.1 nachgewiesen, also vor jeder Änderung.
2. Die Korrekturen sind als eigene Version 2.4.2 klar getrennt und in Changelog und Register dokumentiert (Regel 19).
3. Jede Korrektur wurde gegen beide Stände erneut geprüft (Regel 20). Der Vorher-Stand ist über Commit `2ba9cb8` reproduzierbar.

## Einschränkungen (Regel 6 und 18)

| Einschränkung | Auswirkung |
|---|---|
| Nur Chromium dynamisch getestet | Verhalten der CSP und von `file://`-localStorage in Firefox und Safari ist **NOT TESTED**. Meta-CSP wird von beiden unterstützt; das Risiko eines Funktionsbruchs ist gering, aber nicht nachgewiesen. |
| File System Access API (Datei verknüpfen) | Im Headless-Browser ohne Dateidialog nicht durchgespielt (**NOT TESTED**); statisch geprüft. |
| Keine Zeilen-für-Zeilen-Prüfung aller 11.600 Zeilen | Fokus auf alle Ausgabe-Senken, die 175 Handler-Templates (dynamisch 1.962 Instanzen), Import, Krypto, Speicher und Export. Fachlogik (BIA-Berechnung, Ampeln) wurde nicht auf fachliche Richtigkeit geprüft. |
| Branch-Protection, Secret Scanning und Dependabot auf GitHub | API-Zugriff verweigert (HTTP 403) bzw. `security_and_analysis: null`: **NOT TESTED** |
| Barrierefreiheit | nicht Teil dieses Audits (**NOT TESTED**) |
| Beispielnamen im Demo-Workbook | Ob sie fiktiv sind, lässt sich nicht verifizieren (PRIV-04, HYPOTHESIS) |
| Rechtliche Bewertung | Die DSGVO- und CRA-Zuordnung in 10 ist eine fachliche Orientierung, keine Rechtsberatung |

## Datenumgang während des Audits

- Ausschließlich synthetische Daten.
- Externe Requests wurden lokal abgefangen.
- Keine Übertragung von Daten an Dritte.
- Keine personenbezogenen Daten des Auftraggebers in den Audit-Unterlagen.
