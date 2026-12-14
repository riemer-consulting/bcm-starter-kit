# 19 — Verschlüsselungsarchitektur (AP2)

## Speicher- und Datenflussmatrix

| Speicherort | Schlüssel | Inhalt | v2.4.2 | v2.5.0 |
|---|---|---|---|---|
| localStorage | `bcm_workbook_v1` | Arbeitsstand inkl. Versions-Snapshots und Logo | Klartext | nur Platzhalter (`{"schemaVersion":999999,"bcmEncryptedStore":true,…}`) |
| localStorage | `bcm_enc_workbook` | Arbeitsstand | – | AES-256-GCM |
| localStorage | `bcm_enc_autobackup_1…5` | automatische Sicherungen (Vollkopie, Grund, Zeitpunkt) | Klartext (`bcm_autobackup_N`) | AES-256-GCM |
| localStorage | `bcm_enc_recovery_<ts>[_…]` | Rohdaten nicht ladbarer Stände, übernommene Altversion-Daten | Klartext (`bcm_workbook_recovery_<ts>`) | AES-256-GCM |
| localStorage | `bcm_enc_settings` | Minuten bis zur automatischen Sperre | – | AES-256-GCM |
| localStorage | `bcm_enc_vaultstate` | authentifizierter Tresorzustand (`migration: pending/done`) — seit Review RT-P0/CR-P1-1 | – | AES-256-GCM |
| localStorage | `bcm_vault_v1` | umhüllter Datenschlüssel, Salz, KDF-Parameter, Tresor-ID, `createdAt`, `passwordChangedAt`, Migrationshinweis | – | Klartext-Metadaten, Schlüssel nur umhüllt; die Metadaten steuern keine Datenverarbeitung |
| localStorage | `bcm_quarantine_<ts>_<i>_<name>` | nicht authentifizierbare Chiffretexte | – | unverändert (Chiffretext) |
| localStorage | `bcm_terms_ack_v2.0` | Lizenzbestätigung `'1'` | Klartext | Klartext (nicht sensibel) |
| localStorage | `bcm_purge_signal`, `bcm_lock_signal` | kurzlebige Signale (sofort entfernt) | Purge-Signal | beide; Sperrsignal ist ein AES-GCM-Umschlag unter dem DEK, Purge-Signal wirkt nur ohne Tresor-Datensatz |
| IndexedDB | `bcm_workbook_handles` | FileSystemFileHandle der verknüpften Datei | Dateiname sichtbar | unverändert (Dateiname sichtbar) |
| sessionStorage | – | – | nicht genutzt | nicht genutzt |
| Arbeitsspeicher | `STATE`, `SecureStore.cache`, DEK | Klartext und Schlüssel | immer | **nur entsperrt**; beim Sperren verworfen |
| Datei | verknüpfte Datei | Arbeitsstand JSON | Klartext | Klartext, im UI gekennzeichnet |
| Download | JSON-Export, Sicherung, Recovery-Rohdaten, CSV, PDF | Auszüge/Vollstand | Klartext | Klartext, Dateiname `_UNVERSCHLUESSELT` (JSON/Rohdaten) |
| Download | verschlüsselter Export | Vollstand | AES-GCM (eigenes Passwort) | unverändert |

Statische Prüfung **S-05** stellt sicher, dass `localStorage.setItem` nur über
die freigegebenen Pfade aufgerufen wird. `bcm_workbook_v1` darf nur noch den
Platzhalter erhalten.

## Kryptografische Verfahren

| Zweck | Verfahren | Parameter |
|---|---|---|
| Datenverschlüsselung je Eintrag | AES-256-GCM (Web Crypto) | 96-Bit-IV, für **jeden** Schreibvorgang neu aus `crypto.getRandomValues`; 128-Bit-Tag |
| Zusatzdaten (AAD) je Eintrag | `bcm-enc|v1|<Tresor-ID>|<Eintragsname>|z<0/1>` | bindet den Chiffretext an Tresor, Eintrag und Kompression; Vertauschen, Umbenennen oder Kompressions-Flip schlagen fehl |
| Kompression | gzip (`CompressionStream`), nur wenn verfügbar | vor der Verschlüsselung; Flag ist durch AAD geschützt. Folge: Die sichtbare Länge eines Chiffretexts hängt vom Inhalt ab (grobe Größenangabe für Dritte; kein praktischer Angriff bei diesem Datenbestand) |
| Datenschlüssel (DEK) | 256 Bit Zufall | als `CryptoKey` mit `extractable:false` importiert; Rohbytes werden danach mit Nullen überschrieben |
| Schlüsselumhüllung | AES-256-GCM mit KEK; AAD `bcm-vault|v1|<Tresor-ID>` | 96-Bit-IV je Umhüllung |
| Schlüsselableitung (KEK) | PBKDF2-HMAC-SHA-256 | 600.000 Runden (OWASP-Empfehlung 2023), 128-Bit-Zufallssalz je Umhüllung; Lesegrenzen 100.000 bis 5.000.000 |
| Passwortregeln | mindestens 12 Zeichen, nicht ein einziges wiederholtes Zeichen | Hinweis bei < 20 Zeichen mit < 3 Zeichenklassen |

Es gibt keine eigene Kryptografie, keinen hart codierten Schlüssel und keinen
Generalschlüssel. Das Passwort wird nie gespeichert.

## Umschlagformat (Envelope)

```json
{"f":"bcm-enc","v":1,"k":"workbook","z":1,"iv":"<base64 12 Byte>","ct":"<base64 Chiffretext+Tag>"}
```

Beim Lesen wird zuerst die Struktur geprüft (`f`, `v`, `k`, `z`, IV-Länge),
danach erfolgt die authentifizierte Entschlüsselung. Jede Abweichung führt zu
einer Ausnahme. Beim Entsperren wird der betroffene Eintrag dann in die
Quarantäne verschoben und **nicht** überschrieben.

## Laufzeitmodell

- **Klartext-Spiegel:** `SecureStore.cache` (Map) existiert nur im entsperrten
  Zustand. Lesezugriffe erfolgen synchron aus dem Spiegel. Schreibzugriffe
  aktualisieren den Spiegel sofort und stellen die Verschlüsselung in eine
  **geordnete Warteschlange**.
- **Reihenfolge:** Eine Sicherung vor einer zerstörenden Aktion wird vor dem
  späteren Speichern des Arbeitsstands geschrieben. Zerstörende Aktionen
  warten auf den Abschluss (`backupOrConfirmDestructive` ist asynchron).
  Schlägt die Sicherung fehl, muss ausdrücklich bestätigt werden.
- **Speicherfehler:** Ist der Speicher voll, wird `SAVE_STATUS` auf `error`
  gesetzt und eine Meldung angezeigt. Es wird nie Klartext als Ersatz
  geschrieben (Test T-11).
- **Sperren:** Ausstehende Änderungen werden gespeichert (auch ein bereits
  laufender Speichervorgang wird abgewartet), die Warteschlange wird
  abgearbeitet, dann werden DEK und Spiegel verworfen, die Sperr-Generation
  erhöht (noch laufende Schreibvorgänge verfallen), `STATE` wird zum
  Platzhalter, Dialoge, Workshop-/GF-Overlay, Befehlspalette und
  Druckbereich werden geleert. **Schlägt das Speichern fehl, wird nicht
  gesperrt** (Hinweis mit Export, Wiederholen oder ausdrücklichem Verwerfen;
  T-31). Der Inhalt für die verknüpfte Datei wird zu Beginn des
  Speichervorgangs festgehalten, damit eine Sperre währenddessen keinen
  leeren Stand in die Datei schreibt.
- **Fehlgeschlagene Schreibvorgänge:** Der Klartext-Spiegel wird auf den
  zuletzt gespeicherten Stand zurückgesetzt, damit nie eine nicht
  gespeicherte Sicherung angezeigt wird.

## Integritätsprüfung

| Manipulation | Erkennung |
|---|---|
| Chiffretext oder Tag verändert | GCM-Authentifizierung schlägt fehl → Quarantäne (T-07) |
| Eintrag umbenannt oder vertauscht | AAD-Abweichung → Quarantäne (Selbsttest) |
| Eintrag aus anderem Tresor eingeschleust | AAD (Tresor-ID) → Quarantäne (Selbsttest) |
| Tresor-Datensatz verändert (Salz, IV, Schlüssel) | Umhüllung nicht entschlüsselbar → kein Entsperren (T-07) |
| Tresor-Datensatz zerstört | Bildschirm „Schlüsseldaten nicht lesbar“ (T-07) |
| **Rückspiel** eines älteren, echten Chiffretexts | **nicht erkannt** (Restrisiko, dokumentiert) |
| Löschen von Einträgen durch fremden Code | nicht verhinderbar; Verfügbarkeit hängt an Exporten (dokumentiert). Seit Review CR-P2-3 gemeldet: fehlender Arbeitsstand (Integritätshinweis, T-29), fehlender Tresor-Datensatz bei vorhandenen Einträgen („Schlüsseldaten fehlen“, T-29) |
| Klartext im Format einer Altversion eingeschleust (inkl. gefälschtem `migration:"pending"`) | wird nie Arbeitsstand oder Sicherung, nur gekennzeichneter Recovery-Eintrag; Laden nur nach Importprüfung (T-26, T-27) |
| Klartext-Metadaten des Tresor-Datensatzes (`createdAt`, `passwordChangedAt`, `migration`) | nicht authentifiziert; steuern seit dem Review keine Datenverarbeitung mehr (maßgeblich ist der verschlüsselte Eintrag `vaultstate`) |
