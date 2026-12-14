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
  fortgesetzt. Ein Abbruch wird nie als Erfolg gemeldet. War der
  Arbeitsstand zum Zeitpunkt des Abbruchs noch nicht verschlüsselt, legt die
  Anwendung ihn verschlüsselt als Wiederherstellungsdatensatz ab und
  **fragt Sie**, ob Sie ihn als Arbeitsstand übernehmen möchten. Sie zeigt
  dazu Kundenname und Prozessakten an. Übernehmen Sie ihn nur, wenn Sie ihn
  als Ihren Stand erkennen — auch eine andere Datei auf dem Rechner könnte
  unverschlüsselte Daten abgelegt haben.
- Nach Abschluss der Umstellung erzeugt die Anwendung einen neuen
  Datenschlüssel. Daten aus der Umstellungsphase können danach nicht mehr
  zurückgespielt werden.
- Ist der Speicherplatz des Browsers voll, wird die Umstellung nicht
  abgeschlossen. Sie können trotzdem entsperren; die unverschlüsselten Daten
  bleiben erhalten und Sie erhalten einen Hinweis, wie Sie Platz schaffen.
- Schreibt eine noch offene ältere Version während der Umstellung, geht
  dieser neuere Stand nicht verloren: er wird zusätzlich verschlüsselt als
  Wiederherstellungsdatensatz abgelegt.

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
Danach verwirft die Anwendung den Schlüssel und alle Verweise auf die
Klartextdaten. Offene Dialoge, Druckvorschauen, die GF-Ansicht, der
Workshop-Modus und die Befehlssuche (Strg+K) werden geschlossen.

> **Technische Grenze:** JavaScript kann Speicherbereiche nicht gezielt
> überschreiben. Nicht mehr referenzierte Klartexte gibt der Browser erst bei
> seiner nächsten Speicherbereinigung frei. Gegen Schadsoftware auf dem
> Rechner schützt die Sperre deshalb nicht.

Kann eine Änderung nicht gespeichert werden (zum Beispiel weil der
Browserspeicher voll ist), **sperrt die Anwendung nicht**, damit nichts
verloren geht. Stattdessen erscheint ein Hinweis mit drei Möglichkeiten:
verschlüsselt exportieren, nach dem Freigeben von Speicherplatz erneut
speichern und sperren, oder ausdrücklich ohne Speichern sperren. Das gilt
auch für die automatische Sperre: Sie wird ausgesetzt, bis das Speichern
wieder gelingt.

## Passwort ändern

**Einstellungen → Datenschutz und Sperre → „Passwort ändern“**. Sie geben das
bisherige und zweimal das neue Passwort ein. Dabei erzeugt die Anwendung
einen **neuen Datenschlüssel** und verschlüsselt alle gespeicherten Einträge
neu. Hat jemand früher die Schlüsseldaten kopiert und kennt das alte
Passwort, kann er damit keine Daten öffnen, die nach dem Wechsel gespeichert
werden. Andere geöffnete Tabs werden gesperrt und mit dem neuen Passwort
wieder entsperrt.

> **Grenze:** Eine vor dem Wechsel angefertigte Kopie der Daten bleibt mit
> dem alten Passwort lesbar. Wurde das alte Passwort bekannt, ist der Wechsel
> trotzdem richtig, schützt aber nur die künftigen Daten.

## Passwort vergessen

Ohne Passwort lassen sich die im Browser gespeicherten Daten **nicht** mehr
öffnen. Unter **„Passwort vergessen?“** auf dem Sperrbildschirm können Sie:

- alle lokalen Daten löschen und neu beginnen (Bestätigung mit „LÖSCHEN“).
  Dabei wird auch eine gespeicherte **Verknüpfung zu einer Datei**
  (Kapitel 4) entfernt, damit der neue, leere Stand Ihre Datei nicht
  überschreibt. Die verknüpfte Datei selbst bleibt unverändert auf Ihrem
  Rechner und kann danach importiert werden;
- danach einen zuvor erstellten **verschlüsselten Export** (mit dessen
  eigenem Passwort) oder eine JSON-Sicherung importieren.

## Mehrere Tabs und ältere Versionen

- **Tabs:** Speichert ein anderer Tab, erscheint wie bisher ein
  Konflikthinweis (siehe [Kapitel 4](04-workbook.md)). Sperren und
  „Für Weitergabe bereinigen“ wirken auf alle Tabs.
- **Ältere Version gleichzeitig offen:** Öffnen Sie eine ältere Kopie der
  Datei (2.4.x oder früher), sieht diese die verschlüsselten Daten nicht und
  meldet „Daten einer neueren Version“. Speichert die alte Version trotzdem
  etwas, erkennt eine **entsperrte** neue Version das sofort, übernimmt die
  Daten verschlüsselt als Wiederherstellungsdatensatz („altversion“), löscht
  die unverschlüsselte Kopie und weist Sie darauf hin. Ihr aktueller
  Arbeitsstand wird dabei nie ersetzt. Inhaltsgleiche Fassungen werden nur
  einmal abgelegt, insgesamt höchstens zehn. Ist die neue Version gerade
  gesperrt, geschieht das beim nächsten Entsperren; bis dahin liegen die
  Daten der alten Version unverschlüsselt im Browser. **Löschen Sie ältere
  Kopien der Datei.**
- **Die Bereinigungsfunktion älterer Versionen** („Für Weitergabe
  bereinigen“ in 2.4.x) kennt die verschlüsselten Einträge nicht und lässt
  sie liegen. Verwenden Sie zum Bereinigen immer Version 2.5.0 oder neuer.

## Beschädigte oder veränderte Daten

Jeder gespeicherte Eintrag ist gegen unbemerkte Veränderung geschützt. Lässt
sich ein Eintrag nicht prüfen (Manipulation, Speicherfehler oder
abgebrochener Schreibvorgang), wird er **nicht geladen**. Er wird unverändert
in eine **Quarantäne** verschoben und Sie erhalten einen Hinweis. Betrifft
das den Arbeitsstand, startet das Starter Kit leer. Sie können dann eine
intakte automatische Sicherung wiederherstellen (siehe
[Kapitel 26](26-datensicherung-recovery.md)) oder einen Export importieren.

Auch **gelöschte** Daten werden gemeldet:

- Fehlt der verschlüsselte Arbeitsstand, erscheint nach dem Entsperren ein
  Hinweis mit dem Verweis auf vorhandene Sicherungen.
- Fehlen die Schlüsseldaten, während verschlüsselte Einträge vorhanden sind,
  erscheint **„Schlüsseldaten fehlen“** statt einer Neueinrichtung. Es wird
  nichts überschrieben. Sie können die verschlüsselten Rohdaten sichern oder
  bewusst neu beginnen.

Alle Daten, die nach dem Entsperren, aus Sicherungen, Versionen oder
Wiederherstellungsdatensätzen geladen werden, prüft die Anwendung genauso
wie eine importierte Datei.

## Wovor schützt die Verschlüsselung — und wovor nicht?

| Situation | Geschützt? |
|---|---|
| Jemand liest den Browserspeicher aus, zum Beispiel über eine andere lokal geöffnete HTML-Datei, ein Programm oder eine Kopie des Browserprofils | **Ja**: ohne Passwort nur unlesbarer Chiffretext |
| Gespeicherte Daten werden verändert oder vertauscht | **Ja, erkannt**: veränderte Einträge werden nicht geladen |
| Eine andere Datei legt unverschlüsselte Daten im Format einer älteren Version ab | **Ja**: sie werden nie zum Arbeitsstand, sondern nur als gekennzeichneter Wiederherstellungsdatensatz übernommen und vor dem Laden geprüft |
| Gespeicherte Daten werden gelöscht | **Nicht verhinderbar, aber gemeldet** (fehlender Arbeitsstand, fehlende Schlüsseldaten). Einzelne gelöschte Sicherungen werden nicht gemeldet. |
| Eine andere Datei stört den Betrieb (z. B. füllt den Speicher oder löscht Einträge) | **Nein**: das ist eine Störung der Verfügbarkeit, kein Datenabfluss. Regelmäßige Exporte sind die Absicherung. |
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
