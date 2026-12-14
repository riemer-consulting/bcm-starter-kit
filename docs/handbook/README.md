# BCM Starter Kit — Benutzerhandbuch (Version 2.5.0)

Dieses Handbuch erklärt das **gesamte** BCM Starter Kit — nicht nur die mit
Version 2.4.0 hinzugekommenen Funktionen — für alle, die damit arbeiten:
BCM-Verantwortliche, Prozessverantwortliche, Workshop-Moderatoren und
neue Anwender.

Es beantwortet zu jeder Funktion: Wofür ist sie da? Wann brauche ich sie?
Wie benutze ich sie? Was macht das Starter Kit automatisch, was muss ich
selbst entscheiden? Es enthält bewusst **keine** internen
Funktionsnamen, Datenstrukturen oder Migrationsdetails — dafür gibt es die
[technische Referenz](../technical/README.md).

Ein vollständiges PDF dieses Handbuchs liegt unter
[`docs/BCM-Starter-Kit_Benutzerhandbuch.pdf`](../BCM-Starter-Kit_Benutzerhandbuch.pdf).
Für den schnellen Einstieg siehe außerdem [Quickstart](../quickstart.md).

## Inhalt

### Einstieg

1. [BCM Starter Kit kennenlernen](01-willkommen.md)
2. [Schnellstart](02-schnellstart.md)
3. [Bedienkonzept und Navigation](03-navigation.md)
4. [Workbook erstellen, öffnen und sichern](04-workbook.md)

### Prozesse dokumentieren

5. [Prozesse erfassen und pflegen](05-prozesse.md)
6. [Kritikalität verstehen und dokumentieren](06-kritikalitaet.md)
7. [Business Impact Analysis (BIA)](07-bia.md)
8. [MTA, RTO und RPO](08-mta-rto-rpo.md)
9. [Mindestfähigkeit](09-mindestfaehigkeit.md)
10. [Ressourcen und Abhängigkeiten](10-ressourcen-abhaengigkeiten.md)
11. [Notbetrieb](11-notbetrieb.md)
12. [Resilienz-Check](12-resilienz.md)

### Workshop und offene Punkte

13. [Workshop-Modus](13-workshop.md)
14. [Parkplatz](14-parkplatz.md)

### Maßnahmen und Qualität

15. [Maßnahmenmanagement](15-massnahmenmanagement.md)
16. [Qualitäts- und Konsistenzprüfung](16-qualitaetspruefung.md)

### Laufende Governance

17. [Review Center](17-review-center.md)
18. [Reviewzyklen](18-reviewzyklen.md)
19. [Reviews durchführen und abschließen](19-reviews-durchfuehren.md)
20. [BCM Timeline](20-timeline.md)
21. [Governance Dashboard](21-governance-dashboard.md)
22. [Management Summary und GF-Ansicht](22-management-summary-gf-ansicht.md)

### Versionen und Freigabe

23. [Versionierung und Versionsvergleich](23-versionierung.md)
24. [Freigabe und Release Readiness](24-freigabe.md)

### Daten, Sicherung und Ausgabe

25. [Import, Export und Verschlüsselung](25-import-export-verschluesselung.md)
26. [Datensicherung und Recovery](26-datensicherung-recovery.md)
27. [PDF-Berichte und Druck](27-pdf-druck.md)
28. [Einstellungen](28-einstellungen.md)

### Praxis

29. [Arbeiten mit Demo-Daten](29-demo-daten.md)
30. [Typischer Arbeitsablauf am Beispiel](30-arbeitsablauf-beispiel.md)
31. [Häufige Fragen und Troubleshooting](31-faq-troubleshooting.md)
32. [Glossar](32-glossar.md)

### Datenschutz und Sicherheit

33. [Datenschutz: Verschlüsselung und Sperre](33-datenschutz-verschluesselung-sperre.md)
34. [Sicherer Umgang mit vertraulichen BCM-Daten](34-sicherer-umgang.md)

## Hinweis zur In-App-Hilfe

An vielen erklärungsbedürftigen Stellen der Anwendung öffnet ein kleines
Hilfe-Symbol (?) eine kurze Direkthilfe. Diese verlinkt am Ende jeweils auf
das passende Kapitel hier für die ausführliche Erklärung. Die Hilfe
funktioniert vollständig offline — sie ist Teil der Anwendungsdatei und
braucht keine Internetverbindung.

## Versionsgeschichte dieses Handbuchs

- **Erste Fassung** (während der Entwicklung von Version 2.4.0): einzelne
  Kapitel zu den damals neuen Governance-Funktionen (Review Center,
  Maßnahmenmanagement, BCM Timeline, Governance Dashboard).
- **Finalisierung zum Release** (Version 2.4.0): Sprache auf den finalen
  Releasezustand aktualisiert, Glossar ergänzt, PDF erzeugt.
- **Vollständige Neustrukturierung** (Version 2.4.0): Aus den bisher nur
  technisch beschriebenen Governance-Funktionen wurde dieses vollständige,
  anwenderorientierte Benutzerhandbuch für die **gesamte** Anwendung
  (nicht nur die damaligen Neuerungen). Die bisherigen vier technischen
  Kapitel wurden dabei nach [`docs/technical/`](../technical/README.md)
  verschoben, und kontextbezogene In-App-Hilfe kam hinzu.
- **Versionsstand aktualisiert** (Version 2.4.1, Chrome-Startup-Hotfix):
  keine inhaltliche Änderung an diesem Handbuch — der Hotfix behebt einen
  reinen Programmstart-Fehler ohne Bedienänderung.
- **Security-Audit-Fixes** (Version 2.4.2): „Für Weitergabe bereinigen“
  entfernt jetzt auch automatische Sicherungen
  ([Kapitel 28](28-einstellungen.md)); externe Logo-URLs werden beim Import
  nicht mehr übernommen; der CSV-Export neutralisiert Formeln.
- **Security & Privacy Hardened Release** (Version 2.5.0): neue Kapitel
  [33](33-datenschutz-verschluesselung-sperre.md) (verschlüsselte
  Speicherung, Passwort, Sperre, Migration) und
  [34](34-sicherer-umgang.md) (sicherer Umgang mit vertraulichen Daten,
  Prüfsummen); angepasst wurden die Kapitel 2, 4, 25, 26, 28 und 31.
