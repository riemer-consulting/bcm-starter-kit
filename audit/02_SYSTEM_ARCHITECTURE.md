# 02 — Systemarchitektur (Ist-Aufnahme)

## Überblick

```
  Nutzer ──► Browser (Chromium/Firefox/Safari)
              │  file:// oder lokaler Webserver
              ▼
     bcm-starter-kit.html  (eine Datei: HTML + CSS + ~11.200 Zeilen Vanilla-JS)
              │
     ┌────────┼──────────────┬───────────────────┬────────────────────┐
     ▼        ▼              ▼                   ▼                    ▼
 localStorage  IndexedDB      File System         Downloads            Druck
 (Arbeitsstand, (nur Datei-   Access API          (JSON, verschl. JSON,(window.print,
  5 Auto-Backups, Handle)     (Chromium, optional) CSV, Recovery-Rohdaten) #print-root)
  Recovery, Lizenz-Ack)
```

- **Kein Backend, keine Netzwerkzugriffe per Skript.** Es gibt keine
  `fetch`-, XHR- oder WebSocket-Aufrufe. Einzige mögliche externe
  Verbindungen sind ein Logo per URL (nur nach manueller Eingabe, seit 2.4.2
  nicht mehr aus Importen) und Links, die der Nutzer anklickt (Website,
  Lizenz, PayPal; `rel="noopener"`).
- **Keine Abhängigkeiten.** Es gibt keine Bibliotheken, keinen Build-Schritt
  und kein CDN.
- **Rendering:** zentrale Funktion `render()` → `app.innerHTML = renderSidebar() + renderMain()`.
  Die UI entsteht aus HTML-Strings, Interaktion läuft über Inline-Handler
  (`onclick="App.…(…)"`). Escaping-Helfer: `escapeHtml`, `safeJsString`,
  `safeAttribute` und `safeUrl`. Für neuen Code gibt es DOM-Helfer
  (`createElement`, `setText`).
- **Datenmodell:** `schemaVersion` 15 mit `meta`, `processes`, `resources`,
  `massnahmen`, `parkplatz`, `reviews` und `versions`. Versionen sind
  Snapshots mit SHA-256-Prüfsumme. Migration erfolgt über eine registrierte
  Kette in `migrateWorkbook()`.
- **Import:** `validateImportData()` umfasst:
  - Größenlimit 20 MB;
  - `stripDangerousKeys`;
  - Mengen- und Textlimits;
  - Enums;
  - ID-Normalisierung (`SAFE_ENTITY_ID_RE`) mit Remap-Tabelle;
  - Referenzbereinigung;
  - Migration.
- **Krypto:** Web Crypto API; AES-GCM 256 mit PBKDF2-SHA256 (600.000 Runden);
  Salt (16 Byte) und IV (12 Byte) zufällig je Export.
- **Resilienz:**
  - 5 rotierende Auto-Backups vor destruktiven Aktionen;
  - Recovery-Snapshots für nicht ladbare Daten;
  - Tab-Konflikterkennung über `storage`-Event;
  - integrierte Selbstprüfung (135 Tests) vor jeder Freigabe.

## Vertrauensgrenzen

| Grenze | Eingehende Daten | Schutzmechanismen |
|---|---|---|
| TB-1: Importdatei → Anwendung | beliebige JSON-Datei (auch von Dritten) | Größenlimit, Schema-Validierung, Key-Stripping, ID-Normalisierung, Escaping bei Ausgabe, CSP (2.4.2) |
| TB-2: verschlüsselte Datei → Anwendung | AES-GCM-Payload | Authentifizierte Entschlüsselung, KDF-Plausibilitätsgrenzen, danach TB-1 |
| TB-3: localStorage → Anwendung | Daten früherer Sitzungen, ggf. anderer `file://`-Seiten | `loadState()` mit Migration und Recovery. Schreibende Fremdseiten im selben Ursprung sind nicht abwehrbar (siehe 03, T-08). |
| TB-4: Anwendung → Export (JSON, CSV, PDF) | eigene Daten | CSV-Neutralisierung (2.4.2); Dateinamen numerisch normalisiert |
| TB-5: Anwendung → Netz | – | CSP `connect-src 'none'` (2.4.2); `img-src https:` nur für manuelle Logo-URL |

## Kennzahlen

| Kennzahl | Wert |
|---|---|
| Codezeilen (Skript) | ca. 11.200 |
| Inline-Handler-Templates | 175 (zur Laufzeit 1.962 Handler im Demo-Workbook) |
| `innerHTML`-Senken | 19 |
| Integrierte Selbsttests | 135 (v2.4.2) |
| Externe Abhängigkeiten zur Laufzeit | 0 |
