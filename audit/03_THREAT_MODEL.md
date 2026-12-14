# 03 — Bedrohungsmodell (STRIDE und LINDDUN)

## Schützenswerte Güter

| Gut | Schutzbedarf | Begründung |
|---|---|---|
| G-1 BCM-Arbeitsstand (Prozesse, Ressourcen, Dienstleister, Schwachstellen, Notbetrieb) | hoch (Vertraulichkeit, Integrität) | Bildet kritische Abhängigkeiten und Schwachstellen eines Unternehmens ab; dient Angreifern als Zielkarte. |
| G-2 Personenbezogene Daten (Verantwortliche, Kontakte) | mittel bis hoch | DSGVO |
| G-3 Versionshistorie mit Freigaben | hoch (Integrität, Nachweis) | Revisions- und Auditnachweis |
| G-4 Verschlüsselte Exporte | hoch (Vertraulichkeit) | einzige technisch zugesicherte Vertraulichkeit |
| G-5 Ausgelieferte HTML-Datei | hoch (Integrität) | Manipulation trifft alle Nutzenden |

## Akteure

| Akteur | Fähigkeiten |
|---|---|
| A-1 Externer Absender einer Workbook-Datei (Berater, Partner, kompromittiertes Postfach) | beliebiger Dateiinhalt (TB-1/TB-2) |
| A-2 Mitnutzer eines Geräts oder Browserprofils | lokaler Zugriff auf localStorage |
| A-3 Angreifer auf die Lieferkette (Repository, Download-Weg) | Manipulation von `bcm-starter-kit.html` |
| A-4 Andere lokale HTML-Datei im selben `file://`-Ursprung | Lese- und Schreibzugriff auf denselben localStorage (browserabhängig) |
| A-5 Netzwerkbeobachter | nur relevant, wenn die App Verbindungen aufbaut (Logo-URL) |

## STRIDE

| ID | Kategorie | Bedrohung | Bewertung / Kontrolle | Befund |
|---|---|---|---|---|
| T-01 | Tampering → Elevation | Präparierte Importdatei schleust Skript ein (Stored XSS) | Escaping, ID-Normalisierung; **Lücke bei Zeichenreferenzen** | SEC-XSS-01 (P1, behoben) |
| T-02 | Information Disclosure | XSS liest G-1 und lässt Daten über Netz abfließen | v2.4.1 ohne CSP; v2.4.2 `connect-src 'none'`. Restkanäle: Bild-Request (`img-src https:`), Navigation | SEC-CSP-01, SEC-INL-01 |
| T-03 | Information Disclosure | Datei verrät beim Öffnen Zeitpunkt und IP (Logo-URL) | v2.4.2: URL wird beim Import verworfen | PRIV-02 (behoben) |
| T-04 | Information Disclosure | Reste nach „Bereinigen“ auf geteiltem Gerät | v2.4.2: vollständige Löschung | PRIV-01 (behoben) |
| T-05 | Information Disclosure | Lesen des localStorage durch A-2 | designbedingt Klartext; dokumentiert | PRIV-03 (offen) |
| T-06 | Tampering | Prototype Pollution über `__proto__`/`constructor` | `stripDangerousKeys`; dynamisch bestätigt | PASSED |
| T-07 | Denial of Service | Riesige Datei, tiefe Verschachtelung, extreme KDF-Runden | 20-MB-Limit, Mengenlimits, KDF max. 5 Mio. (gemessen 0,9 s, asynchron) | PASSED |
| T-08 | Tampering | A-4 überschreibt localStorage im selben `file://`-Ursprung | `loadState()` validiert, migriert und isoliert Defekte. Ein inhaltlich plausibler, aber falscher Stand ist nicht erkennbar. Restrisiko, dokumentiert. | Hinweis in 05 |
| T-09 | Tampering | Manipulierte Exportdatei (unverschlüsselt) | keine Integritätssicherung; dokumentiert in data-storage-and-privacy.md. Verschlüsselte Datei: AES-GCM authentifiziert. | akzeptiert |
| T-10 | Tampering (Supply Chain) | Manipulierte HTML-Datei im Umlauf | keine Prüfsummen oder Signatur | SUP-01 |
| T-11 | Repudiation | Freigaben nicht nachvollziehbar | Versionssnapshots mit SHA-256, Bearbeiterfeld; kein kryptografischer Nachweis der Person. Für das Einsatzziel angemessen. | Hinweis |
| T-12 | Spoofing | – | kein Login, keine Identitäten: **NOT APPLICABLE** | – |
| T-13 | Tampering | Formel-Injection in exportierte CSV | v2.4.2 neutralisiert | SEC-CSV-01 (behoben) |
| T-14 | Elevation | Gefährliche URL-Schemata (`javascript:`, `data:text/html`, SVG) | `safeUrl()`-Whitelist, Selbsttest | PASSED |

## LINDDUN

| Kategorie | Bewertung |
|---|---|
| Linking | Logo-URL ermöglichte das Verknüpfen von Öffnungsvorgängen (PRIV-02, behoben) |
| Identifying | IP-Adresse über Logo-URL (PRIV-02, behoben) |
| Non-repudiation | nicht relevant |
| Detecting | Ob eine Person die App nutzt, ist ohne Netzverkehr nicht erkennbar (PASSED) |
| Data Disclosure | Klartext im Browser (PRIV-03); unvollständige Bereinigung (PRIV-01, behoben) |
| Unawareness | Die Meldung „vollständig bereinigt“ war irreführend (PRIV-01, behoben); Speicherorte sind gut dokumentiert |
| Non-compliance | Datenminimierung durch das Werkzeug unterstützt (personenbezogene Felder optional, Kennzeichnung „personenbezogen“) |

## Angriffsbaum zu SEC-XSS-01 (vor Korrektur)

```
Ziel: BCM-Daten eines Unternehmens abgreifen
└─ Präparierte Workbook-JSON an Zielperson senden (A-1)          [leicht]
   └─ Zielperson importiert die Datei                              [üblicher Arbeitsablauf]
      └─ Ressource als SPOF ohne Alternative → Befund C7/Q10       [vom Angreifer steuerbar]
         └─ Zielperson klickt in der Qualitätsprüfung „+ Maßnahme“  [üblicher Arbeitsablauf]
            └─ JS läuft im Kontext der Datei
               ├─ liest localStorage (alle Workbooks und Backups)
               └─ Abfluss per Bild-Request oder Navigation (keine CSP in 2.4.1)
```
