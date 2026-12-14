# 20 — Schlüsselmanagement

## Schlüsselhierarchie

```
Passwort (nur im Kopf / Passwort-Manager; nie gespeichert)
   │  PBKDF2-HMAC-SHA-256, 600.000 Runden, 128-Bit-Salz (bcm_vault_v1.kdf.salt)
   ▼
KEK (Key Encryption Key) — nur während Einrichtung/Entsperren/Passwortwechsel im Speicher
   │  AES-256-GCM, AAD = Tresor-ID
   ▼
DEK (Data Encryption Key, 256 Bit Zufall) — gespeichert NUR umhüllt (bcm_vault_v1.wrap)
   │  zur Laufzeit: CryptoKey, extractable:false, nur im Arbeitsspeicher des entsperrten Tabs
   ▼
Einträge bcm_enc_* — AES-256-GCM, neuer IV je Schreibvorgang, AAD = Tresor-ID|Name|Kompression
```

## Lebenszyklus

| Vorgang | Ablauf | Sicherheitseigenschaft |
|---|---|---|
| Einrichtung | Tresor-ID (128 Bit), DEK (256 Bit) aus `getRandomValues`; Umhüllung mit KEK aus dem Passwort; Datensatz schreiben; DEK nicht exportierbar importieren; Rohbytes nullen | Kein Klartextschlüssel gespeichert |
| Entsperren | KEK ableiten → DEK enthüllen (GCM prüft) → importieren → alle Einträge entschlüsseln | Falsches Passwort und veränderter Datensatz sind nicht unterscheidbar (eine Meldung) |
| Fehlversuche | ab dem 3. Fehlversuch Wartezeit 1, 2, 4 … max. 30 s (nur im Arbeitsspeicher) | erschwert Ausprobieren am Gerät; **kein** Schutz gegen Offline-Angriffe auf eine Kopie, dafür sorgen die 600.000 Runden |
| Sperren (manuell/auto/Signal) | speichern → Warteschlange leeren → DEK- und Spiegel-Referenzen verwerfen | Schlüssel und Klartext sind nach der Speicherbereinigung des Browsers nicht mehr im Arbeitsspeicher; ein deterministisches Löschen ist in JavaScript nicht möglich (Grenze) |
| Passwortwechsel (`rotateVaultKey`, seit Review CR-P2-1) | altes Passwort prüfen → authentifiziertes Sperrsignal an andere Tabs, kurz warten → **neuer DEK und neue Tresor-ID** → alle Einträge aus dem Spiegel neu versiegeln (asynchron) → falls sich der Speicher dabei änderte, Wiederholung → in **einem synchronen Block** alle Einträge und den Tresor-Datensatz ersetzen; Einträge ohne Spiegel in die Quarantäne → Gegenprobe; bei Fehler vollständiges Zurückschreiben | Ein früher kopierter Tresor-Datensatz plus altes Passwort öffnet keine danach geschriebenen Daten (T-28). Andere Tabs sperren über das Signal bzw. spätestens bei geänderter Tresor-ID, ohne mit dem alten Schlüssel zu schreiben. |
| Passwort vergessen | keine Wiederherstellung; „Alle lokalen Daten löschen“ (Bestätigung „LÖSCHEN“) | Es existiert bewusst kein Hintertür-Mechanismus |
| Bereinigung | zuerst sperren (Sperr-Generation erhöhen, laufende Schreibvorgänge verfallen), dann Tresor-Datensatz, alle `bcm_enc_*`, Quarantäne, Altdaten, Lizenzflag und die gespeicherte Dateiverknüpfung (IndexedDB) löschen; Signal an andere Tabs; Nachlauf nach 1,5 s entfernt verspätete Schreibvorgänge, solange kein neuer Tresor existiert | Danach ist kein Schlüsselmaterial mehr vorhanden; andere Tabs reagieren nur, wenn der Tresor tatsächlich fehlt |
| Abschluss einer Umstellung (Nachtest N1) | nach `vaultstate = done` dieselbe Rotation wie beim Passwortwechsel, mit demselben Passwort | Chiffretexte der Umstellungsphase sind wertlos |
| Gleichzeitige Tresor-Vorgänge mehrerer Tabs (Nachtest N3) | Entsperren und Rotation laufen, wo verfügbar, unter einer Web-Lock-Sperre (`navigator.locks`, Name `bcm-vault-op`); zusätzlich prüft das Entsperren vor jeder Quarantäne, ob sich Tresor-ID oder Umhüllung inzwischen geändert haben, und bricht dann ohne Änderung ab | kein Verschieben gültiger Einträge in die Quarantäne (T-40) |
| Gegenproben beim Wechsel (Nachtest N4) | Entschlüsselung aller neu versiegelten Einträge und des neuen Datensatzes **vor** dem Austausch; danach nur noch Warnung, nie „fehlgeschlagen“ | keine falsche Meldung „altes Passwort gilt weiter“ |
| Signale zwischen Tabs | Sperrsignal = AES-GCM-Umschlag (Eintragsname `locksignal`) mit Zeitstempel unter dem DEK; Bereinigungssignal wirkt nur, wenn `bcm_vault_v1` fehlt | fremde Dateien können weder sperren noch ein Neuladen auslösen (T-34) |

## Grenzen des Schlüsselmanagements

- **Kopien des alten Tresor-Datensatzes:** Seit dem Review erzeugt ein
  Passwortwechsel einen neuen DEK. Wer den alten Datensatz samt Chiffretexten
  bereits **vor** dem Wechsel kopiert hat und das alte Passwort kennt, kann
  diese alte Kopie weiterhin lesen; neu geschriebene Daten nicht. Das lässt
  sich technisch nicht verhindern.
- **Arbeitsspeicher:** JavaScript erlaubt kein garantiertes Überschreiben. Der
  DEK ist nicht exportierbar, d. h. Skriptcode kann ihn nicht auslesen,
  sondern nur benutzen. Code, der im entsperrten Tab läuft, kann aber
  entschlüsselte Daten lesen. Davor schützt die CSP.
- **Mehrere Tabs:** Jeder Tab hält im entsperrten Zustand eine eigene
  DEK-Referenz. Sperren wirkt per Signal auf alle Tabs; eine fremde Datei
  kann dieses Signal ebenfalls auslösen (nur Verfügbarkeit, keine
  Vertraulichkeit).
- **Wiederherstellung:** Verlorene Passwörter sind nicht wiederherstellbar.
  Für den Betrieb heißt das: regelmäßige verschlüsselte Exporte mit
  hinterlegtem Passwort, z. B. im Passwort-Manager der Organisation.
