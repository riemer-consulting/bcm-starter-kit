<p align="center">
  <img src="assets/logo-main.png" alt="BCM Starter Kit" width="420">
</p>

<h3 align="center">Open Source Edition</h3>

<p align="center">
  A single-file, offline Business Continuity Management workbook.<br>
  No installation. No account. No cloud. No tracking.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache%202.0-blue.svg"></a>
  <img alt="Version" src="https://img.shields.io/badge/version-2.5.0-informational">
  <img alt="No build step" src="https://img.shields.io/badge/build-none%20required-brightgreen">
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-brightgreen">
</p>

<p align="center">
  <img src="assets/screenshots/dashboard.png" alt="Executive view of BCM Starter Kit with the demo workbook loaded" width="800">
</p>

*(Executive view, with the fictional demo workbook loaded. Further screenshots are still missing — see [Screenshots](#screenshots) below.)*

---

## What is this?

**BCM Starter Kit** is a complete Business Continuity Management (BCM) workbook packaged as a single HTML file. Open it in a browser and you have process records, business impact analysis, minimum viable capability planning, critical resource tracking, emergency operations documentation, resilience checks, a measures catalog, version history, and PDF reporting — with nothing to install and nothing leaving your machine unless you choose to export it.

It was originally built for practical, hands-on BCM work in small and mid-sized organizations that need a structured starting point without procuring, deploying, or paying for a full GRC platform.

## Why this exists

Most Business Continuity Management tooling falls into one of two categories: expensive enterprise GRC suites that are overkill for a first BCM initiative, or a scattering of spreadsheets and Word templates with no structure connecting them. BCM Starter Kit is meant to sit between the two — structured enough to produce a defensible, audit-ready result, simple enough that a single file you can email, put on a USB stick, or check into a private repository *is* the entire deployment.

## Key features

- **Process records** — steckbrief, 60-second pitch, business impact analysis, minimum viable capability, critical resources, emergency operations, resilience check, and measures per process, with a completeness indicator throughout.
- **Structured dependencies** — process-to-process dependencies by ID (not free text), with detection of cycles, contradictions, and orphaned references, and a multi-step critical-chain analysis.
- **Data-quality-aware management view** — a compact executive dashboard that keeps confirmed risks strictly separate from data-quality gaps, so an incomplete field is never mistaken for a validated finding.
- **Release governance** — a configurable readiness check with hard blockers and acknowledgeable warnings before a workbook can be marked "Approved"; approval automatically snapshots an immutable version.
- **Versioning built in** — every saved version is checksummed and comparable against any other, without needing external version control.
- **PDF reporting** — a genuinely short executive summary and a full detailed report, both generated entirely client-side via the browser's print function.
- **Encrypted at rest** *(2.5.0)* — everything the app keeps in the browser (workbook, version history, automatic backups, recovery data) is encrypted with AES-256-GCM under a random data key that is itself protected by your password (PBKDF2-SHA-256, 600,000 iterations). Lock button, automatic lock after inactivity, password change; tampered entries are detected and quarantined. Other local HTML files can no longer read your BCM data from the shared browser storage.
- **Strict Content-Security-Policy** *(2.5.0)* — no inline JavaScript at all: scripts and the stylesheet run only via their SHA-256 hashes (no `'unsafe-inline'` or `'unsafe-eval'` for scripts), images only as embedded `data:` URLs, no network access of any kind, no frames, plugins or form targets. Imported and stored data can never become executable code.
- **Encrypted export for sharing** — password-protected export (AES-GCM, PBKDF2 600,000 iterations, Web Crypto API) for channels you don't fully trust; unencrypted exports are clearly marked `_UNVERSCHLUESSELT`.
- **142 built-in self-tests** plus an automated test suite (10 static checks, 40 browser scenarios in Chromium, 29 of them also in WebKitGTK) — see [`test/README.md`](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/test/README.md).
- **Review Center** *(2.4.0)* — plans, tracks and prioritizes recurring reviews (process, BIA, emergency operations, resources) per process, with deterministically computed overdue/upcoming flags and no opaque scoring. Each review type can have its own optional review-cycle policy (3/6/12/24 months, custom, or event-driven) — no due date is ever invented when no policy is set.
- **Measures management 2.0** *(2.4.0)* — measures now track where they came from (review, parking lot, quality finding, resilience check, or manual), a six-value status model (open/planned/in progress/blocked/done/discarded — "done" still never implies "effective"), and plausibility hints (blocked without a reason, done without effectiveness proof).
- **BCM Timeline** *(2.4.0)* — a filterable, chronological view of business-relevant BCM events (process created, reviews planned/started/completed, measures created/completed, effectiveness checked, criticality/MTA/RTO/RPO/emergency-operations changes, versions and releases), derived entirely from existing timestamped data rather than a separate audit log.
- **Governance Dashboard** *(2.4.0)* — a deterministic, explained "what do I need to do next?" list on the landing page, combining review, measure, decision, and data-quality signals with no score, no AI, and no stored KPIs — everything is recomputed from existing data on every render.

## Getting started

1. Download `bcm-starter-kit.html` from the [latest release](https://github.com/riemer-consulting/bcm-starter-kit/releases/latest) (or clone this repository). Each release lists SHA-256 checksums in `SHA256SUMS`; verify with `sha256sum -c SHA256SUMS` (see [SECURITY.md](SECURITY.md)). Older versions remain available on the [releases page](https://github.com/riemer-consulting/bcm-starter-kit/releases).
2. Open the file in a modern desktop browser — double-click it, or drag it into a browser window.
3. Accept the license notice on first launch.
4. Either start with an empty workbook, or click **Load sample data** to explore a fictional demo company first.

No server, no build step, no dependencies to install. See [`docs/quickstart.md`](docs/quickstart.md) for a full walkthrough in under ten minutes, or [`docs/user-guide.md`](docs/user-guide.md) for complete documentation.

### This repository also contains BCM Tabletop-Regie

A separate, independent tool for running live BCM tabletop exercises (crisis simulations) — see [`tabletop-regie/README.md`](tabletop-regie/README.md). It shares no code or data model with BCM Starter Kit above; both just happen to live in the same repository.

To start either tool, run `start.sh` (macOS/Linux) or `start.bat` (Windows) in the repository root (repository checkout only — the release ZIP contains just the BCM Starter Kit) and pick one from the menu — it either opens `bcm-starter-kit.html` directly, or starts the Tabletop-Regie server for you.

### Try the demo workbook

[`examples/demo-workbook.json`](examples/demo-workbook.json) contains a fictional company ("Musterbau GmbH") with six fully worked-out processes, eleven resources and nine structured dependencies. Open BCM Starter Kit, click **Import JSON** in the top bar, and load it to see every feature populated with realistic (fictional) data. See [`examples/README.md`](examples/README.md).

## Offline by design

BCM Starter Kit makes no network requests of its own once loaded — enforced by its Content-Security-Policy — and does not embed any analytics, telemetry, or third-party scripts. The only exception is a customer logo you deliberately configure by `https:` address. There is no server component — everything runs in your browser. See [`docs/data-storage-and-privacy.md`](docs/data-storage-and-privacy.md) for the full picture, including exactly what is stored where and what you are responsible for when sharing exported files.

## Where your data lives

By default, your workbook is kept **encrypted** in the browser's local storage on the device you're using; you unlock it with your password (since 2.5.0 — upgrading from 2.4.x is guided, see [`docs/migration-v2.5.md`](docs/migration-v2.5.md)). The password cannot be reset — keep encrypted exports as backups. On Chromium-based browsers (Chrome, Edge, Opera, Brave) you can additionally link the app to a real file on disk via the File System Access API — every change is then written straight to that file, similar to a desktop word processor. On other browsers, use the built-in JSON export/import instead. Nothing is ever sent anywhere automatically.

## Browser compatibility

| Feature | Chrome / Edge / Opera / Brave | Firefox | Safari |
|---|---|---|---|
| Core application | ✅ | ✅ | ✅ |
| Local storage autosave (encrypted, 2.5.0) | ✅ | ✅ (not tested automatically, see below) | ✅ (tested with WebKitGTK, not Safari) |
| Direct file linking (File System Access API) | ✅ | ❌ (use JSON export/import) | ❌ (use JSON export/import) |
| PDF export (via browser print) | ✅ | ✅ | ✅ |
| Encrypted export/import (Web Crypto API) | ✅ | ✅ | ✅ |

A recent desktop browser is recommended; the interface is not optimized for small mobile screens. Automated tests for 2.5.0 ran in Chromium and in WebKitGTK (the WebKit engine, not Apple Safari); Firefox and Safari could not be tested automatically in the build environment — see [`audit/23_BROWSER_COMPATIBILITY.md`](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/audit/23_BROWSER_COMPATIBILITY.md).

## License

BCM Starter Kit is licensed under the [Apache License, Version 2.0](LICENSE). You are free to use, modify, and redistribute it — including commercially — provided that copyright and license notices are preserved and that any files you change are marked as changed. See [NOTICE](NOTICE) for the required attribution notice.

```
Copyright © 2026 Marco Riemer
Originally developed by Marco Riemer — https://www.riemer-consulting.de
Licensed under the Apache License, Version 2.0.
```

## Contributing

Contributions are welcome — bug reports, documentation improvements, and pull requests alike. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request, and note that **this project intentionally does not add fachlich (business-logic) features casually**: the data model and migration chain are treated as a stable contract. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community expectations.

## Roadmap

BCM Starter Kit was considered **functionally complete** for its original 2.x scope. Version **2.4.0 "Governance & Lifecycle"** completes the ongoing BCM lifecycle on top of that — Review Center, review cycles, Measures management 2.0, BCM Timeline, and the Governance Dashboard — see [`roadmap/RELEASE_2_4.md`](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/roadmap/RELEASE_2_4.md). Version **2.5.0 "Security & Privacy Hardened Release"** adds encryption at rest, a strict Content-Security-Policy, CI and reproducible releases without new business features. Beyond that, there is no committed roadmap of further new business features; possible Reporting & Compliance extensions are sketched in [`roadmap/RELEASE_2_5.md`](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/roadmap/RELEASE_2_5.md). Other future work is expected to focus on:

- Documentation and translation improvements — the application's own interface is German-only, and there is no internationalization infrastructure in place today
- Additional demo/example workbooks
- Remaining accessibility work — version 2.2.0 covered labelling, keyboard operability, dialog semantics and focus handling; screen-reader testing with real assistive technology and a formal WCAG conformance assessment have **not** been carried out
- The missing screenshots listed below
- Community-contributed bug fixes

Substantial changes to the data model or migration chain will always be treated as a major, carefully considered decision — see [`docs/architecture.md`](docs/architecture.md).

## Supported versions

| Version | Status |
|---|---|
| 2.x | ✅ Actively supported |
| < 2.0 | ❌ No longer supported — please upgrade |

See [SECURITY.md](SECURITY.md) for how to report a vulnerability and [SUPPORT.md](SUPPORT.md) for how to get help.

## Documentation

- [Quickstart](docs/quickstart.md) — first ten minutes
- [User Guide](docs/user-guide.md) — complete English reference
- [Benutzerhandbuch (German, 34 chapters)](docs/handbook/README.md) — complete, task-oriented user handbook, including data protection (chapter 33) and safe handling of confidential BCM data (chapter 34)
- [Migration to 2.5.0](docs/migration-v2.5.md) — what happens to existing (unencrypted) data
- [Benutzerhandbuch (PDF, German)](docs/BCM-Starter-Kit_Benutzerhandbuch.pdf) — PDF export of the handbook above
- [Technical Reference (German)](docs/technical/README.md) — internal data model and calculation logic, kept separate from the user handbook
- [Architecture](docs/architecture.md) — how the application is built
- [Data Storage & Privacy](docs/data-storage-and-privacy.md)
- [Release Process](docs/release-process.md) — reproducible build, checksums, SBOM, verification
- [Tests](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/test/README.md) — how to run all checks locally (identical to CI)
- [Audit documents](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/audit/00_EXECUTIVE_SUMMARY.md) — security/privacy audit and the v2.5.0 hardening (from [`audit/18_SECURITY_HARDENING_CONCEPT.md`](https://github.com/riemer-consulting/bcm-starter-kit/blob/main/audit/18_SECURITY_HARDENING_CONCEPT.md))
- [FAQ](docs/faq.md)

## Screenshots

Four screenshots exist; the rest still need to be captured manually from a running instance — see the note in [`assets/screenshots/README.md`](assets/screenshots/README.md).

| View | File | Present |
|---|---|---|
| Executive view (shown at the top of this README) | `assets/screenshots/dashboard.png` | ✅ |
| Dashboard — Governance Dashboard | `assets/screenshots/governance-dashboard.png` | ✅ |
| Review Center | `assets/screenshots/review-center.png` | ✅ |
| BCM Timeline | `assets/screenshots/timeline.png` | ✅ |
| Process record | `assets/screenshots/process-record.png` | ❌ still to capture (documentation maintenance, not a release blocker) |
| Measures catalog | `assets/screenshots/measures.png` | ❌ still to capture (documentation maintenance, not a release blocker) |
| PDF report | `assets/screenshots/pdf-report.png` | ❌ still to capture (documentation maintenance, not a release blocker) |
| Settings | `assets/screenshots/settings.png` | ❌ still to capture (documentation maintenance, not a release blocker) |
| Startup screen | `assets/screenshots/startup-screen.png` | ❌ still to capture (documentation maintenance, not a release blocker) |

Note that the existing file is named `dashboard.png` but actually shows the **executive view**. The name is kept as-is because it is referenced from this README; renaming it would be a separate, deliberate change. The three Governance Dashboard/Review Center/BCM Timeline screenshots above were captured headlessly (Chromium via Playwright) against the demo workbook, at 1440×1000; the remaining ones still need manual capture in a desktop browser, as this environment cannot drive dialogs that depend on OS-level chrome (e.g. the native print dialog for the PDF report screenshot).

---

<p align="center">
  <sub>BCM Starter Kit – Open Source Edition · Originally developed by Marco Riemer · Apache License 2.0</sub>
</p>
