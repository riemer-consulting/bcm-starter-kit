# 25 — Release-Integrität und Software-Lieferkette (AP4)

## Release-Prozess

`tools/release/build-release.mjs` (nur Node.js, keine Abhängigkeiten):

1. **Vorprüfung:** Die CSP passt zum Skript, sonst Abbruch.
2. **Positivliste:** Nur diese Inhalte werden ausgeliefert:
   - die Anwendung;
   - `README.md`, `LICENSE`, `NOTICE`, `SECURITY.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`;
   - das Demo-Workbook;
   - das Handbuch als Markdown und PDF;
   - die Anwenderdokumentation und Logos/Screenshots.

   Ausgeschlossen sind `audit/`, `test/`, `tools/`, `.github/`, `tabletop-regie/`, `roadmap/`, `node_modules` und `dist/`.
3. **Inhaltsprüfung jeder Datei:**
   - verbotene Pfade und Dateitypen (`.env`, `.pem`, `.key`, Logs, Datenbanken);
   - private Schlüssel und Tokens (GitHub, AWS, Slack, API-Keys);
   - Testmarker `SYNTH-…`;
   - Speicherauszüge `bcm_enc_…`;
   - E-Mail-Adressen außerhalb der Platzhalter-Domänen.
4. **Reproduzierbares ZIP:** Dateien sortiert, feste Zeitstempel (01.01.2026), unkomprimiert. Zwei Builds desselben Commits sind bitgleich; `--verify` prüft das.
5. **Ausgabe:**
   - ZIP;
   - Einzeldatei `bcm-starter-kit.html`;
   - `release-manifest.json` (Version, Commit, Sauberkeit des Arbeitsbaums, jede Datei mit Größe und SHA-256, CSP-Hash, Werkzeugversionen);
   - `sbom.cdx.json` (CycloneDX 1.5);
   - `SHA256SUMS`.
6. **Verifikation:**
   - Prüfsummen neu berechnen;
   - ZIP-Inhalt gegen das Manifest prüfen (keine fehlenden und keine zusätzlichen Dateien);
   - HTML im ZIP mit der Einzeldatei vergleichen;
   - Inhaltsprüfung erneut ausführen.

## SBOM und Lizenzen

- **Laufzeitkomponenten: keine.** Die Anwendung ist eine einzelne HTML-Datei ohne externe Skripte, Schriften oder Bibliotheken; alle Bilder sind eingebettet (`data:`). Statische Prüfung S-09 und das SBOM belegen das.
- **Werkzeuge** (nicht ausgeliefert) sind in `test/package-lock.json` dokumentiert: Playwright 1.63.0 und playwright-core (Apache-2.0); pandoc nur für den PDF-Bau.
- **Lizenz des Produkts:** Apache-2.0 mit `LICENSE` und `NOTICE`. Mitgelieferte Dateien enthalten keine Fremdkomponenten mit abweichender Lizenz.

## Authentizität (Signierung)

| Option | Bewertung | Status |
|---|---|---|
| SSH-Signatur von `SHA256SUMS` (`ssh-keygen -Y sign`, Namensraum `file`) | sicher, ohne zusätzliche Infrastruktur; der Maintainer-Schlüssel ist bei GitHub hinterlegt und damit überprüfbar | im Werkzeug implementiert (`--sign`); **nicht ausgeführt**, weil kein Schlüssel des Maintainers verfügbar ist (keine unautorisierten Schlüssel erzeugen) |
| Signierte Git-Tags | belegt die Herkunft des Commits | Empfehlung zum finalen Release |
| GitHub Artifact Attestations (SLSA-Provenance) | stärkster Herkunftsnachweis | erfordert einen Release-Workflow mit `id-token: write` und eine gepinnte Action; kein Bestandteil dieses Auftrags (Veröffentlichungsverbot) |

## Release Candidate v2.5.0-rc1 (lokal)

Gebaut mit `node tools/release/build-release.mjs --label rc1`. Ergebnis, Prüfsummen und Inhaltsliste stehen in [27](27_RELEASE_CANDIDATE_V250.md).
Die Artefakte liegen nur lokal und werden **nicht** veröffentlicht.

## Umgang mit bereits ausgelieferten älteren Versionen

| Version | Problem | Empfehlung |
|---|---|---|
| ≤ 2.4.1 | Stored XSS (SEC-XSS-01), unvollständige Bereinigung, Tracking-Logo | dringend ersetzen |
| 2.4.2 | Klartext im Browser, `'unsafe-inline'` | nach Freigabe von 2.5.0 ersetzen |

Maßnahmen nach der Freigabe:
- Release-Notes mit deutlichem Upgrade-Hinweis;
- optional ein GitHub Security Advisory für ≤ 2.4.1;
- in SECURITY.md ist 2.4.x nur noch eingeschränkt unterstützt (geändert).
