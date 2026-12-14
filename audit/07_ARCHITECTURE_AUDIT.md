# 07 — Architektur-Audit (ARCH-01)

## Stärken

- **Minimale Angriffsfläche:** kein Server, keine Konten, keine Abhängigkeiten, keine Netzwerkzugriffe per Skript.
- **Klare Vertrauensgrenze beim Import:** `validateImportData()` als einziger Eingang für Fremddaten, auch für verschlüsselte Dateien und das Öffnen von Dateien.
- **Datenmodell:** versioniert und migriert über eine registrierte Kette. Unbekannte Schemata führen in die Recovery und werden nicht still verworfen.
- **Defense-in-Depth:** strukturelle Normalisierung (IDs, Enums, Farben), Escaping bei der Ausgabe und seit 2.4.2 eine CSP.

## Schwächen und Vorschläge

| ID | Thema | Vorschlag | Aufwand |
|---|---|---|---|
| SEC-INL-01 | String-HTML mit Inline-Handlern erzwingt `'unsafe-inline'` | Event-Delegation: `data-action="qualityFindingToMassnahme"` plus `data-args` (JSON über `escapeHtml`). Eine zentrale `click`/`input`-Behandlung ruft eine Whitelist von `App`-Methoden auf. Danach CSP mit Skript-Hash. Die Umstellung kann je Ansicht schrittweise erfolgen. | 6–10 PT |
| PRIV-03 | Klartext im gemeinsamen `file://`-Ursprung | optionaler verschlüsselter Speichermodus, alternativ Betrieb über einen lokalen Webserver | 5–8 PT bzw. Doku |
| – | Eine Datei mit 11.200 Zeilen | Quellcode in Module aufteilen und per einfachem, reproduzierbarem Build wieder zu einer Datei zusammenfügen. Erhöht die Prüfbarkeit, bricht aber das Prinzip „kein Build-Schritt“. Abwägen, deshalb nur Hinweis. | 3–5 PT |

## Bewertung

Die Architektur passt zum Zweck: Ein portables Offline-Werkzeug für
Workshops und kleine Organisationen. Für einen zentral betriebenen,
mehrbenutzerfähigen Einsatz mit hohem Schutzbedarf wäre sie nicht ausgelegt.
Das ist in README und SECURITY.md auch so beschrieben.
