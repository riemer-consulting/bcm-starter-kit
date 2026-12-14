# 34. Sicherer Umgang mit vertraulichen BCM-Daten

BCM-Unterlagen sind für Angreifer besonders wertvoll: Sie zeigen, welche
Prozesse und Systeme ein Unternehmen am dringendsten braucht, wo es keine
Alternativen gibt und wer im Notfall entscheidet. Dieses Kapitel fasst
zusammen, was das Starter Kit technisch schützt und was organisatorisch bei
Ihnen bleibt.

## Was das Starter Kit technisch leistet

- **Keine Cloud, kein Server, keine Übertragung.** Die Anwendung baut von
  sich aus keine Netzwerkverbindungen auf; eine eingebaute
  Sicherheitsrichtlinie verhindert das zusätzlich. Einzige Ausnahme ist ein
  Kundenlogo, das Sie bewusst per https-Adresse eintragen.
- **Verschlüsselte Speicherung im Browser** (AES-256-GCM) mit Passwort,
  Sperre und automatischer Sperre (siehe [Kapitel 33](33-datenschutz-verschluesselung-sperre.md)).
- **Schutz vor manipulierten Dateien:** Importierte Workbook-Dateien werden
  geprüft. Inhalte bleiben reine Daten und werden nie als Programmcode
  ausgeführt. Das gilt auch für Daten aus Sicherungen, Versionen und
  Wiederherstellungsdatensätzen. Die Anwendung lädt keine Inhalte aus dem
  Internet, auch keine Logos.
- **Verschlüsselter Export** mit eigenem Passwort für die Weitergabe.
- **Vollständige Bereinigung** vor der Weitergabe eines Geräts
  („Für Weitergabe bereinigen“, [Kapitel 28](28-einstellungen.md)).
- **Integritätsprüfung der Programmdatei** über veröffentlichte
  SHA-256-Prüfsummen (siehe unten).

## Was organisatorisch bei Ihnen bleibt

| Thema | Empfehlung |
|---|---|
| Gerät | Nur auf verwalteten, aktuellen Geräten mit Bildschirmsperre und Festplattenverschlüsselung arbeiten |
| Browserprofil | Ein eigenes Profil für BCM-Arbeit; keine unbekannten Browser-Erweiterungen; keine HTML-Dateien unbekannter Herkunft im selben Profil öffnen |
| Passwort | Lang (Passphrase), einmalig, im Passwort-Manager; nicht per E-Mail weitergeben |
| Arbeitsplatz verlassen | „Sperren“ klicken; automatische Sperre nicht länger als nötig einstellen |
| Weitergabe an Dritte | Nur den **verschlüsselten Export** verschicken, das Passwort über einen anderen Kanal (z. B. Telefon) mitteilen |
| Unverschlüsselte Dateien | JSON-, CSV- und PDF-Exporte sowie die verknüpfte Datei sind unverschlüsselt. Nur in geschützten Ablagen speichern und nicht benötigte Kopien löschen |
| Personenbezogene Daten | Nur so viele Kontaktdaten wie nötig erfassen. Das Feld „enthält personenbezogene Daten“ an Ressourcen nutzen. Datenschutzbeauftragte einbinden |
| Ältere Programmversionen | Alte Kopien der Datei löschen; nur die aktuelle Version verwenden |
| Gerät weitergeben | Vorher „Für Weitergabe bereinigen“ ausführen |
| Sicherung | Regelmäßig verschlüsselt exportieren und die Wiederherstellung gelegentlich ausprobieren |

## Herkunft der Programmdatei prüfen

Jedes Release enthält eine Datei `SHA256SUMS`. So prüfen Sie, ob Ihre Datei
dem veröffentlichten Stand entspricht:

- **Windows (PowerShell):** `Get-FileHash .\bcm-starter-kit.html -Algorithm SHA256`
- **macOS/Linux:** `shasum -a 256 bcm-starter-kit.html` bzw. `sha256sum -c SHA256SUMS`

Der angezeigte Wert muss exakt mit dem Eintrag in `SHA256SUMS`
übereinstimmen. Startet die Anwendung nicht und zeigt stattdessen
„konnte nicht gestartet werden“, wurde die Datei möglicherweise verändert.
Laden Sie sie dann erneut aus der offiziellen Quelle.

## Hinweis

Diese Hinweise sind fachlich-technische Empfehlungen und ersetzen keine
Rechts- oder Datenschutzberatung. Für verbindliche Vorgaben (zum Beispiel
Schutzbedarf, Verzeichnis von Verarbeitungstätigkeiten, technische und
organisatorische Maßnahmen) sind die zuständigen Stellen Ihrer Organisation
einzubeziehen.
