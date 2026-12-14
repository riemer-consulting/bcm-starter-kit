# 10 — Compliance-Mapping

> Die Zuordnung zeigt, welche Anforderungen **technisch** geprüft wurden und
> welche Evidenz vorliegt. Sie ist **keine Konformitätserklärung** und keine
> Rechtsberatung. Für verbindliche Aussagen (DSGVO, CRA, ISO) sind die
> zuständigen Fachabteilungen einzubeziehen.

## Anwendbarkeit

| Rahmenwerk | Anwendbar? | Begründung |
|---|---|---|
| OWASP Top 10 (2021) | ja, teilweise | Client-seitige Web-App; Kategorien zu Server, Authentifizierung und Logging entfallen |
| OWASP ASVS 4.0.3 | ja, ausgewählte Kapitel | V5 (Validation/Encoding), V6 (Crypto), V8 (Data Protection), V14 (Config) |
| OWASP WSTG | ja | Client-side Testing (CLNT), Input Validation (INPV) |
| CWE | ja | Klassifikation der Befunde |
| CVSS 3.1 | ja | für die vier technisch belastbar bewertbaren Befunde |
| STRIDE / LINDDUN | ja | siehe 03 |
| DSGVO | ja, beim Einsatz | Verantwortlich ist die einsetzende Organisation; das Werkzeug unterstützt Art. 5, 25 und 32 |
| EU Cyber Resilience Act | **Einordnung offen** | Freie Open-Source-Software ohne Monetarisierung fällt nach Erwägungsgrund 18 bzw. Art. 2 voraussichtlich nicht unter die Herstellerpflichten. Das Spendenlink (PayPal) und Beratungsbezug sind rechtlich zu prüfen. Meldeweg und SBOM sind unabhängig davon gute Praxis. |
| SBOM / SLSA | ja, als gute Praxis | siehe 09 |
| BSI IT-Grundschutz / ISO 27001 | indirekt | relevant für die einsetzende Organisation (z. B. CON.8, APP.1.4); nicht Gegenstand des Software-Audits |

## Mapping der Prüfungen

| Anforderung | Inhalt | Evidenz | Status v2.4.2 |
|---|---|---|---|
| OWASP A03 Injection / ASVS 5.3.3 | kontextbezogenes Output-Encoding | SEC-XSS-01, E-02 bis E-04, Selbsttest | erfüllt (verifiziert) |
| CWE-1236 (OWASP „CSV Injection“) | CSV-Injection | SEC-CSV-01, E-09 | erfüllt |
| ASVS 5.5.x / CWE-502, CWE-1321 | sichere Deserialisierung, Prototype Pollution | E-05 | erfüllt |
| ASVS 5.1.x | Eingabevalidierung (Typen, Mengen, Längen) | E-05 | erfüllt |
| ASVS 6.2.x, 6.3.x | Algorithmen, Zufall | E-06 | erfüllt |
| ASVS 8.2.x / 8.3.x | clientseitiger Datenschutz, Löschbarkeit | PRIV-01, PRIV-03 | teilweise (Klartext at rest) |
| ASVS 14.4.3 | CSP | SEC-CSP-01 | teilweise (`unsafe-inline`, SEC-INL-01) |
| OWASP A05 Misconfiguration | Härtung | SEC-CSP-01 | teilweise |
| OWASP A06 Vulnerable Components | Komponenten | keine Laufzeitabhängigkeiten | erfüllt |
| OWASP A08 Integrity Failures | Integrität der Auslieferung | SUP-01 | offen |
| DSGVO Art. 5 Abs. 1 lit. c, f | Datenminimierung, Vertraulichkeit | 05 | unterstützt |
| DSGVO Art. 17 (technische Löschbarkeit) | vollständige Löschung | PRIV-01 | technisch unterstützt (seit 2.4.2) |
| DSGVO Art. 25 | Privacy by Default (kein Netzabruf durch Fremddateien) | PRIV-02 | unterstützt (seit 2.4.2) |
| DSGVO Art. 32 | Verschlüsselung | verschlüsselter Export ja, at rest nein | teilweise |
| CRA Anhang I Teil II (falls anwendbar) | Schwachstellenmeldung, SBOM | OPS-01, SUP-02 | offen |
