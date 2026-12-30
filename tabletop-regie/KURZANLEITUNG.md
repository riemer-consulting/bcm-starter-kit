# Kurzanleitung: BCM Tabletop-Regie

Die Tabletop-Regie führt eine Krisenstabsübung: Lagekarten erscheinen auf einer Bühne (Beamer oder zweiter Bildschirm), vertrauliche Karten gehen per E-Mail an einzelne Rollen, die Moderation steuert alles aus einer eigenen Ansicht. Enthalten sind drei Szenarien: **NordTech** (Ransomware), **Waterkant** (Brand im Rechenzentrum) und **Dünnwerder** (öffentliche Verwaltung, gesperrtes Rathaus).

## 1. Voraussetzungen

- **Node.js ab Version 20** (LTS von nodejs.org). Prüfen: Eingabeaufforderung öffnen, `node -v` eingeben.
- Ein aktueller Browser (Edge, Chrome, Firefox).
- Beim **ersten** Start eine Internetverbindung (Pakete werden einmalig nachgeladen).
- Optional für echte E-Mails: Zugangsdaten eines Mailservers (SMTP). Ohne Mailserver lässt sich alles ausprobieren, nur die vertraulichen Karten kommen nicht per Mail an.

## 2. Starten

1. Projekt herunterladen (GitHub: „Code“ → „Download ZIP“) und entpacken.
2. Im Hauptordner **`start.bat`** doppelklicken (macOS/Linux: `start.sh`) und **2** für „BCM Tabletop-Übung“ wählen.
3. Das schwarze Fenster offen lassen, solange geübt wird. Schließen beendet die Anwendung.
4. Im Browser öffnen: **http://localhost:4173/setup.html**

Die Anwendung läuft nur auf diesem Rechner; andere Geräte im Netz erreichen sie nicht.

Ohne `start.bat`: Ordner `tabletop-regie` öffnen, in die Adresszeile des Explorers `cmd` tippen, dann `npm install` und `npm start`.

## 3. Übung einrichten (Seite „Setup“)

1. **Szenario:** NordTech, Waterkant oder Dünnwerder auswählen, „Szenario wechseln“.
2. **E-Mail (optional):** Mailserver eintragen und „Einstellungen speichern“, mit „Test-E-Mail senden“ prüfen. Zum Ausprobieren **„Trockenlauf (Testmodus)“** aktivieren und eine eigene Adresse als Dummy-Adresse eintragen: Dann gehen alle Mails dorthin, mit Hinweis, wer eigentlich gemeint war.
3. **Rollen:** Übungsdauer wählen und „Passende Rollen vorschlagen“ (oder „Alle“).
4. **Teilnehmende:** Unter „Teilnehmer importieren (aus Excel oder CSV)“ Namen und E-Mail-Adressen einfügen und „Übernehmen“, dann „Auf Teams verteilen“ und „Teilnehmerliste speichern“. Zum Ausprobieren nur Testadressen verwenden.
5. **Ablauf:** Zeitmodus „Zieldauer vorgeben“, Dauer (45–180 Min.) und optional einen Schwerpunkt wählen.
6. **„Übung vorbereiten“** klicken. Alle Teilnehmenden erhalten Begrüßung und Rollenbeschreibung, die Moderation öffnet sich.

## 4. Übung durchführen (Moderation)

1. **„Bühne öffnen“**, das Fenster auf Beamer oder zweiten Bildschirm ziehen, dort **„Ton aktivieren & Übung anzeigen“** (oder „Ohne Ton anzeigen“). Nur die Bühne teilen, **nie die Moderation**: Dort stehen alle vertraulichen Inhalte.
2. **„Jetzt beginnt die Krise“**: Nach 30 Sekunden läuft die Übungszeit, die Lagen kommen von selbst.
3. Während der Übung:
   - **Nächste Ereignisse / „Zeitsprung hierhin“:** zur nächsten Lage springen, wenn der Tisch fertig ist.
   - **„Pause“ / „Fortsetzen“:** hält Zeit und Versand an.
   - **Entscheidungen mit Folgen:** die Entscheidung des Tisches anklicken; sie verändert spätere Lagen, Karten und die Rechnung.
   - **Manuell auslösen:** Überraschungen; die Ansicht zeigt, wann eine Karte passt.
   - **Nicht eingeplante Karten:** ausgelassene Karten mit „Jetzt einsetzen“ nachholen. Für Waterkant beschreibt das Handbuch, welche Karte wann passt.
   - **Verschickte vertrauliche Karten:** wer was bekommen hat. Schlägt eine Mail fehl, steht dort „mündlich oder auf Papier übergeben“.
   - **Moderationsleitfaden:** Hinweise und Fragen je Lage.
4. **„Krise beenden – Abschluss zeigen“**, dann mit „Weiter“ durch Nacharbeiten, Rechnung und Fazit.

## 5. Abschluss

- **Gesamteinschätzung (Team):** Kriterien mit 0/1/2 bewerten, Notizen ergänzen.
- **„Protokoll herunterladen“:** Ablauf, Entscheidungen, Karten, Bewertung und Maßnahmenplan, ohne Namen.
- **Urkunden:** „Alle Urkunden senden“.

## 6. Weitere Unterlagen

- Dünnwerder-Moderationshandbuch: `docs/verwaltung-moderationshandbuch.md`
- Waterkant-Moderationshandbuch: `docs/waterkant-moderationshandbuch.md`
- NordTech-Unterlagen: `docs/` (Handbuch, Medienmatrix, Gesamtpaket)
- Ausführliche Beschreibung der Anwendung: `README.md`
- Erklärung für Teilnehmende: http://localhost:4173/ablauf.html

## 7. Wenn etwas nicht geht

| Problem | Lösung |
|---|---|
| `start.bat` meldet „Node.js 20 oder neuer wird benötigt“ | Node.js LTS installieren (ggf. über die IT), dann erneut starten |
| Erster Start bricht beim Installieren ab | Internetverbindung bzw. Firmen-Proxy prüfen; mit `npm install` im Ordner `tabletop-regie` wiederholen |
| Browser zeigt „Seite nicht erreichbar“ | Läuft das schwarze Fenster noch? Adresse genau `http://localhost:4173/setup.html` |
| Keine Mails | Mailserver prüfen („Test-E-Mail senden“) oder Testmodus nutzen; Karten notfalls mündlich übergeben |
| Kein Ton auf der Bühne | Auf der Bühne „Ton aktivieren & Übung anzeigen“ klicken; in der Moderation darf der Ton nicht ausgeschaltet sein |

Hinweis: Die Szenarien sind fiktiv. Rechtliche, versicherungs- oder arbeitsschutzrechtliche Aussagen in den Karten sind Übungsannahmen und ersetzen keine fachliche Beratung.
