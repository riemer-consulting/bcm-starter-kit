# Migration auf Version 2.5.0 (verschlüsselte Speicherung)

Diese Anleitung richtet sich an Anwenderinnen und Anwender, die das BCM
Starter Kit bereits in einer Version bis 2.4.x genutzt haben.

## Was ändert sich?

Bis Version 2.4.x lagen Arbeitsstand, Versionshistorie, automatische
Sicherungen und Wiederherstellungsdaten **unverschlüsselt** im Browser. Ab
2.5.0 werden sie mit einem von Ihnen gewählten Passwort **verschlüsselt**
gespeichert. Beim Öffnen müssen Sie die Anwendung entsperren.

## Vor der Umstellung (empfohlen)

1. Öffnen Sie Ihre **bisherige** Version und erstellen Sie unter
   *Einstellungen* einen **verschlüsselten Export** (mit eigenem Passwort),
   oder nutzen Sie bei der Umstellung die angebotene unverschlüsselte
   Sicherung.
2. Schließen Sie **alle** Tabs mit der alten Version.

## Umstellung

1. Öffnen Sie die neue Datei `bcm-starter-kit.html` (Version 2.5.0) im
   **selben Browser und Browserprofil** wie bisher. Die Daten liegen im
   Browser, nicht in der Programmdatei.
2. Es erscheint **„Ihre Daten werden jetzt verschlüsselt“** mit einer
   Übersicht der gefundenen Daten.
3. Optional: **„Unverschlüsselte Sicherung herunterladen (JSON)“**.
4. Passwort vergeben (mindestens 12 Zeichen, zweimal eingeben) und
   **„Daten verschlüsseln“** klicken.
5. Die Anwendung verschlüsselt alle Einträge, prüft jede verschlüsselte
   Kopie und entfernt erst dann die unverschlüsselten Einträge.
   Anschließend arbeiten Sie wie gewohnt weiter.

## Was passiert bei einem Abbruch?

- Wird der Browser während der Umstellung geschlossen oder tritt ein Fehler
  auf, bleiben Ihre bisherigen Daten **unverändert** erhalten.
- Die Meldung lautet dann ausdrücklich, dass die Umstellung **nicht**
  abgeschlossen wurde.
- Beim nächsten Öffnen erscheint „Gesperrt“ mit dem Hinweis, dass die
  Umstellung fortgesetzt wird. Nach dem Entsperren mit dem bereits gewählten
  Passwort wird sie abgeschlossen.
- Ist der Browserspeicher voll (er wird bei lokal geöffneten Dateien mit
  anderen HTML-Dateien geteilt), lässt sich trotzdem entsperren. Die
  unverschlüsselten Daten bleiben erhalten, und ein Hinweis erklärt, wie Sie
  Platz schaffen. Beim nächsten Entsperren wird die Übernahme erneut
  versucht.

## Ältere Kopien der Programmdatei

- Eine ältere Version (2.4.x oder früher) erkennt nach der Umstellung
  „Daten einer neueren Version“ und öffnet sie nicht. Bitte **löschen Sie
  ältere Kopien** der Programmdatei.
- Speichert eine ältere Version trotzdem etwas, zum Beispiel nach „Leeres
  Workbook öffnen“, erkennt Version 2.5.0 das sofort in einem **entsperrten**
  Tab, sonst beim nächsten Entsperren. Bis dahin liegen diese Daten
  unverschlüsselt im Browser. Version 2.5.0 übernimmt sie verschlüsselt
  (unter *Wiederherstellung und Sicherungen*, Einträge „altversion“) und
  entfernt die unverschlüsselte Kopie. Ihr Arbeitsstand wird dabei nie
  ersetzt.
- Eine weiter laufende ältere Version speichert bei jeder Änderung neu.
  Inhaltsgleiche Fassungen legt Version 2.5.0 nur einmal ab, insgesamt
  höchstens zehn (die ältesten werden verworfen). Schließen Sie den alten Tab,
  damit nicht immer neue Fassungen entstehen.
- Schreibt die ältere Version **während** der Umstellung, geht dieser Stand
  nicht verloren: Er wird zusätzlich als „altversion“-Eintrag abgelegt.
- Die Bereinigungsfunktion einer älteren Version entfernt die
  verschlüsselten Einträge nicht. Bereinigen Sie mit Version 2.5.0.

## Technische Grenzen

- **Physisch gelöschte Daten:** Das Entfernen eines Eintrags aus dem
  Browserspeicher garantiert nicht, dass ältere Kopien auf dem Datenträger
  sofort physisch überschrieben werden. Der Browser verwaltet seine
  Speicherdateien selbst. Unverschlüsselte Altdaten können deshalb noch eine
  Zeit lang in Speicherdateien des Browserprofils oder in Datensicherungen
  des Rechners vorhanden sein.
  - Bei hohem Schutzbedarf hilft eine Festplattenverschlüsselung des Geräts.
  - Nach der Umstellung kann zusätzlich der Browserverlauf bzw. die
    Websitedaten für lokale Dateien gelöscht werden. Danach ist ein
    erneuter Import aus einem Export nötig.
- **Exporte, PDF und verknüpfte Datei:** Früher erstellte unverschlüsselte
  Exporte, PDFs und eine verknüpfte Datei bleiben unverschlüsselt. Prüfen Sie
  deren Ablage.
- **Anderer Browser oder anderes Profil:** Daten, die in einem anderen
  Browser liegen, werden dort beim ersten Öffnen umgestellt.

## Zurück zur alten Version?

Die alte Version kann verschlüsselte Daten nicht lesen. Wer zurück muss,
exportiert in 2.5.0 eine JSON-Datei (unverschlüsselt) und importiert sie in
der alten Version. Davon raten wir aus Sicherheitsgründen ab.
