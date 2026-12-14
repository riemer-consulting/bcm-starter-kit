# 33. Datenschutz: Verschlüsselung und Sperre

## Wofür ist diese Funktion da?

In einem BCM-Workbook stehen sensible Informationen: kritische Prozesse,
Abhängigkeiten von Dienstleistern und IT-Systemen, Schwachstellen,
Ansprechpartner und Notfallpläne. Seit Version 2.5.0 speichert das BCM
Starter Kit diese Daten im Browser **ausschließlich verschlüsselt**. Ohne
Ihr Passwort sind sie nicht lesbar, auch nicht für andere Webseiten oder
andere HTML-Dateien, die Sie im selben Browser öffnen.

## Erster Start: Datenschutz einrichten

Beim ersten Öffnen erscheint nach dem Lizenzhinweis der Bildschirm
**„Datenschutz einrichten“**:

![Bildschirm „Datenschutz einrichten“](images/13-datenschutz-einrichten.png)

1. Vergeben Sie ein Passwort mit **mindestens 12 Zeichen**. Am besten eignet
   sich eine lange Passphrase aus mehreren Wörtern, die Sie in einem
   Passwort-Manager ablegen.
2. Wiederholen Sie das Passwort.
3. Klicken Sie auf **„Verschlüsselung einrichten und starten“**.

Danach arbeiten Sie wie gewohnt. Alles, was Sie eingeben, wird automatisch
verschlüsselt gespeichert.

> **Wichtig:** Das Passwort wird nirgends gespeichert und kann **nicht
> zurückgesetzt** werden. Es gibt bewusst keinen Generalschlüssel und keine
> „Passwort vergessen“-Wiederherstellung, denn jede solche Hintertür könnte
> auch ein Angreifer nutzen. Sichern Sie Ihren Stand deshalb regelmäßig über
> den **verschlüsselten Export** (siehe [Kapitel 25](25-import-export-verschluesselung.md)).

## Umstellung von einer früheren Version (2.4.x oder älter)

Haben Sie das Starter Kit in diesem Browser schon vor Version 2.5.0 genutzt,
erscheint stattdessen **„Ihre Daten werden jetzt verschlüsselt“**:

- Die Anwendung zeigt, was sie gefunden hat, zum Beispiel einen Arbeitsstand
  mit sechs Prozessakten und zwei automatische Sicherungen.
- Über **„Unverschlüsselte Sicherung herunterladen (JSON)“** können Sie
  vorher eine Sicherung ziehen. Diese Datei ist unverschlüsselt. Bewahren
  Sie sie sicher auf oder löschen Sie sie nach erfolgreicher Umstellung.
- Nach der Passwortvergabe verschlüsselt die Anwendung alle vorhandenen
  Daten und **prüft jede verschlüsselte Kopie**. Erst danach entfernt sie die
  unverschlüsselten Einträge.
- Bricht der Vorgang ab, zum Beispiel weil der Browser geschlossen wird,
  gehen keine Daten verloren. Beim nächsten Entsperren wird die Umstellung
  fortgesetzt. Ein Abbruch wird nie als Erfolg gemeldet.

Details: [Migrationsanleitung](../migration-v2.5.md).

## Entsperren

Bei jedem Öffnen der Datei, nach einem Neuladen und nach einem
Browser-Neustart zeigt das Starter Kit **„Gesperrt“**.

![Sperrbildschirm](images/14-gesperrt.png)

 Geben Sie Ihr Passwort
ein und drücken Sie Enter oder **„Entsperren“**.

- Bei einem falschen Passwort erscheint ein Hinweis. Ab dem dritten
  Fehlversuch müssen Sie vor dem nächsten Versuch einige Sekunden warten.
- Jeder Browser-Tab wird einzeln entsperrt. Der Schlüssel liegt nur im
  Arbeitsspeicher des jeweiligen Tabs.

## Sperren

- **Manuell:** Schaltfläche **„Sperren“** oben rechts oder unter
  **Einstellungen → Datenschutz und Sperre → „Jetzt sperren“**. Das Sperren
  wirkt auf **alle** geöffneten Tabs.
- **Automatisch:** nach einer einstellbaren Zeit ohne Eingabe (5, 15, 30, 60
  oder 240 Minuten; Standard 15 Minuten).

![Einstellungen → Datenschutz und Sperre](images/15-einstellungen-datenschutz.png)

Beim Sperren werden ausstehende Änderungen noch verschlüsselt gespeichert.
Danach sind Schlüssel und Klartext aus dem Arbeitsspeicher entfernt. Offene
Dialoge, Druckvorschauen und der Workshop-Modus werden geschlossen.

## Passwort ändern

**Einstellungen → Datenschutz und Sperre → „Passwort ändern“**. Sie geben das
bisherige und zweimal das neue Passwort ein. Ihre Daten bleiben unverändert;
nur der Schlüssel wird mit dem neuen Passwort geschützt. Andere geöffnete
Tabs bleiben entsperrt. Beim nächsten Entsperren gilt das neue Passwort.

## Passwort vergessen

Ohne Passwort lassen sich die im Browser gespeicherten Daten **nicht** mehr
öffnen. Unter **„Passwort vergessen?“** auf dem Sperrbildschirm können Sie:

- alle lokalen Daten löschen und neu beginnen (Bestätigung mit „LÖSCHEN“);
- danach einen zuvor erstellten **verschlüsselten Export** (mit dessen
  eigenem Passwort) oder eine JSON-Sicherung importieren.

## Mehrere Tabs und ältere Versionen

- **Tabs:** Speichert ein anderer Tab, erscheint wie bisher ein
  Konflikthinweis (siehe [Kapitel 4](04-workbook.md)). Sperren und
  „Für Weitergabe bereinigen“ wirken auf alle Tabs.
- **Ältere Version gleichzeitig offen:** Öffnen Sie eine ältere Kopie der
  Datei (2.4.x oder früher), sieht diese die verschlüsselten Daten nicht und
  meldet „Daten einer neueren Version“. Speichert die alte Version trotzdem
  etwas, erkennt die neue Version das, übernimmt die Daten verschlüsselt,
  löscht die unverschlüsselte Kopie und weist Sie darauf hin. **Löschen Sie
  ältere Kopien der Datei.**

## Beschädigte oder veränderte Daten

Jeder gespeicherte Eintrag ist gegen unbemerkte Veränderung geschützt. Lässt
sich ein Eintrag nicht prüfen (Manipulation, Speicherfehler oder
abgebrochener Schreibvorgang), wird er **nicht geladen**. Er wird unverändert
in eine **Quarantäne** verschoben und Sie erhalten einen Hinweis. Betrifft
das den Arbeitsstand, startet das Starter Kit leer. Sie können dann eine
intakte automatische Sicherung wiederherstellen (siehe
[Kapitel 26](26-datensicherung-recovery.md)) oder einen Export importieren.

## Wovor schützt die Verschlüsselung — und wovor nicht?

| Situation | Geschützt? |
|---|---|
| Jemand liest den Browserspeicher aus, zum Beispiel über eine andere lokal geöffnete HTML-Datei, ein Programm oder eine Kopie des Browserprofils | **Ja**: ohne Passwort nur unlesbarer Chiffretext |
| Gespeicherte Daten werden verändert oder vertauscht | **Ja, erkannt**: veränderte Einträge werden nicht geladen |
| Jemand nutzt Ihre **entsperrte** Anwendung am Platz | **Nein**: sperren Sie beim Verlassen des Platzes, die automatische Sperre begrenzt das Zeitfenster |
| Schadsoftware, ein kompromittiertes Betriebssystem oder ein manipulierter Browser | **Nein** |
| Bösartige Browser-Erweiterungen mit Zugriff auf Webseiten bzw. lokale Dateien | **Nein**: nur vertrauenswürdige Erweiterungen verwenden |
| Unverschlüsselte Exporte (JSON, CSV, PDF) und die **verknüpfte Datei** | **Nein**: diese Dateien sind unverschlüsselt und klar so gekennzeichnet |
| Ein Angreifer mit Schreibzugriff ersetzt den aktuellen Stand durch einen **älteren, echten** verschlüsselten Stand | **Nicht erkannt** (Rückspiel-Angriff). Das ist eine bekannte Grenze. |
| Erraten des Passworts durch Ausprobieren auf einer Kopie der Daten | **Erschwert** durch 600.000 Runden Schlüsselableitung. Ein langes Passwort ist entscheidend. |

## Was muss ich selbst tun?

- Ein langes Passwort wählen und sicher aufbewahren (Passwort-Manager).
- Beim Verlassen des Arbeitsplatzes sperren.
- Regelmäßig einen **verschlüsselten Export** als Sicherung anlegen.
- Unverschlüsselte Exporte nur bewusst erstellen und sicher ablegen.
- Ältere Kopien der Programmdatei löschen.

Weitere Hinweise: [Kapitel 34 — Sicherer Umgang mit vertraulichen BCM-Daten](34-sicherer-umgang.md).
