# 08 — Resilienz-Audit (REL-01, PERF-01)

| Szenario | Prüfung | Ergebnis |
|---|---|---|
| Beschädigter Speicherstand (ungültiges JSON) | Startup-Regression | PASSED: Recovery-Dialog, Rohdaten bleiben erhalten |
| Zu neues oder unbekanntes Schema | Startup-Regression | PASSED: kein Überschreiben, Recovery |
| Migrationspflichtiger Altbestand (Schema 1 → 15) | Startup-Regression mit Demo-Daten | PASSED |
| Speicher nicht verfügbar oder voll | statisch: `try/catch`, Meldung, `backupOrConfirmDestructive` fragt nach | PASSED (statisch) |
| Zwei Tabs gleichzeitig | statisch: `storage`-Event, Konfliktdialog, Sicherung des überschriebenen Stands | PASSED (statisch), dynamisch NOT TESTED |
| Destruktive Aktionen (Ersetzen, Wiederherstellen) | Auto-Backup vor der Aktion, 5 Slots | PASSED. Ausnahme ist seit 2.4.2 bewusst „Für Weitergabe bereinigen“ (PRIV-01). |
| Große Importdatei (18,3 MB, 5.000 Ressourcen) | gemessen | JSON-Parse 22 ms, Validierung 1.015 ms: PASSED |
| Präparierte KDF-Rundenzahl (5 Mio.) | gemessen | 873 ms, asynchron: PASSED |
| Fehlerhafte Datentypen beim Import | 9 Varianten | PASSED (keine Exception) |
| Selbstprüfung vor Freigabe | `runSelfTests()` vor Statuswechsel | PASSED (135/135) |

## Restrisiken

- **Datenverlust durch Browser-Bereinigung:** Löscht die nutzende Person die Website-Daten, ist der Stand weg. Das ist dokumentiert. Abhilfe sind die Datei-Verknüpfung oder regelmäßige JSON-Exporte.
- **PRIV-01-Korrektur:** „Nur bereinigen“ hat jetzt kein automatisches Sicherheitsnetz mehr. Abgesichert ist das durch:
  - die verpflichtende Eingabe „LÖSCHEN“;
  - einen Dialogtext, der Sicherungen ausdrücklich nennt;
  - die Alternative „Erst als JSON sichern, dann bereinigen“.
