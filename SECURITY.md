# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| 2.5.x | ✅ |
| 2.4.x | ⚠️ Security fixes only until 2.5.0 is published — please upgrade (2.4.1 and older contain a known stored-XSS issue, fixed in 2.4.2) |
| < 2.4 | ❌ |

Only the latest release is actively maintained. If you are running an
older version, please upgrade before reporting an issue — it may already be
fixed.

## Reporting a Vulnerability

**Please do not open a public GitHub issue for security vulnerabilities.**

If you believe you have found a security issue in BCM Starter Kit, please
report it privately by emailing the maintainer through
[www.riemer-consulting.de](https://www.riemer-consulting.de), or by using
GitHub's private vulnerability reporting feature on this repository
(**Security** tab → **Report a vulnerability**), if enabled.

Please include:

- A description of the vulnerability and its potential impact
- Steps to reproduce it (a minimal example workbook or import file, if
  relevant)
- The browser and version you tested in
- Whether you believe user data could be exposed, and how

This is a community-maintained open source project without a dedicated
security team or a service-level agreement. There is no bug bounty program.
Reasonable effort will be made to acknowledge reports and investigate
promptly, but response times are not guaranteed. Responsible disclosure is
appreciated: please give a reasonable amount of time for a fix to be released
before disclosing publicly.

## Known Security Boundaries

BCM Starter Kit is a single-page, client-side application with no backend.
Understanding its security model requires understanding what it does and does
not protect against:

### What the application does

- **Output escaping.** All user-entered and imported text that is rendered as
  HTML is passed through escaping helpers (`escapeHtml`, `safeAttribute`,
  `safeUrl`, `safeJsString`) before being inserted into the page, specifically
  to prevent cross-site scripting (XSS) via workbook content or imported
  files.
- **Import hardening.** Imported JSON is size-limited, recursively stripped
  of dangerous object keys (such as `__proto__`), checked for ID uniqueness,
  validated against expected value ranges, and schema-migrated in a
  registered, auditable chain — see `validateImportData()` and
  `migrateWorkbook()` in the source. Since 2.2.0 this also covers workbook
  metadata (`meta.version`, `meta.accent`), version numbers rendered into
  inline event handlers, entity IDs rendered into attributes, and list fields
  that arrive as something other than a list — the last of which could
  previously make the interface abort while rendering.
- **No inline event handlers.** Since 2.5.0 the generated markup contains no
  `on…=` attributes at all. Interactive elements carry JSON data attributes
  that a single delegated listener resolves against an allowlist of
  application functions; no code is ever built from strings. (`safeJsString()`
  from 2.4.2 is therefore gone.)
- **Strict Content-Security-Policy.** Since 2.5.0 scripts are allowed only
  via the SHA-256 hash of the one application script — no `'unsafe-inline'`,
  no `'unsafe-eval'`. Stylesheets are allowed only via the hash of the one
  `<style>` element (`style-src-elem`; `style` attributes remain allowed),
  images only as `data:` URLs, and `default-src`, `connect-src`,
  `object-src`, `frame-src`, `worker-src`, `base-uri` and `form-action` are
  `'none'`. The CSP is a second line of defence, not a replacement for
  escaping. Known limits of a meta-tag CSP: it cannot prevent a navigation by
  an injected `<meta http-equiv="refresh">` and does not govern every
  prefetch hint; the primary defence is that no markup can be injected.
- **One validation for every path into the application state.** Since 2.5.0
  the workbook loaded after unlocking, automatic backups, version snapshots,
  recovery data and the state adopted from another tab are validated exactly
  like an imported file (enum values, structure, dangerous keys).
- **No external images.** Since 2.5.0 logos are only embedded (uploaded);
  a logo address entered in an earlier version is kept as text but no longer
  loaded. Links remain restricted to safe schemes; `javascript:` and similar
  schemes are rejected.
- **Spreadsheet export.** Since 2.4.2 the CSV export prefixes cells starting
  with `=`, `+`, `-`, `@`, tab or carriage return with an apostrophe to
  prevent formula injection when the file is opened in a spreadsheet.
- **Local-only cryptography.** The optional encrypted export feature uses
  AES-GCM with a PBKDF2-derived key (SHA-256, 600,000 iterations, a fresh
  random salt and IV for every export) via the browser's native Web Crypto
  API. The password is never transmitted or stored — losing it means the
  export is unrecoverable by design. A minimum password length of 12
  characters is enforced.
- **Forward-compatible key derivation.** Since 2.2.0 the encrypted file
  declares its own KDF parameters, so the iteration count can be raised
  again later without making existing files unreadable. Files written by
  earlier versions (250,000 iterations) still open; a self-test guards this.
  An iteration count outside a plausible range is rejected rather than
  honoured, so a tampered file can neither weaken key derivation nor hang the
  browser.

### What is explicitly out of scope

- **Encryption at rest protects stored data, not a running, unlocked app.**
  Since 2.5.0 everything kept in browser storage is encrypted (AES-256-GCM,
  data key wrapped by a PBKDF2-SHA-256 key with 600,000 iterations, key only
  in memory while unlocked; a password change generates a new data key and
  re-encrypts everything). This protects against reading the storage —
  including by other local HTML files that share the `file://` origin — and
  detects tampering. Plaintext planted by another file in the format of an
  older version is never promoted to the working state, only kept as a
  labelled recovery entry. It does **not** protect against someone using the
  unlocked application, malware, a compromised browser or OS, malicious
  browser extensions, or an attacker who can run code in the page while it
  is unlocked. A **rollback** to an older, genuine ciphertext by someone with
  write access to the storage is not detected, and a copy of the storage taken
  before a password change stays readable with the old password. The
  password cannot be recovered by design.
- **Local storage is shared by every tab and by any other page on the same
  origin.** Other pages cannot read the encrypted data, but they can delete
  or overwrite it (availability/integrity: tampering is detected, deletion
  cannot be prevented; a missing working state or missing key data is
  reported). They can also fill the shared storage quota. Keep encrypted
  exports as backups.
- **The linked file on disk is not encrypted.** Use the encrypted export for
  anything leaving a protected location.
- **No integrity protection for unencrypted files.** An unencrypted JSON
  export or a linked file on disk can be modified by anyone who can write to
  it. Import validation is built to keep a tampered file from harming the
  application, and it will reject or repair structurally invalid data — but it
  cannot tell you that a plausible-looking value was altered. The encrypted
  export does provide integrity (AES-GCM is authenticated: a modified file
  fails to decrypt rather than opening with altered content).
- **Imported files are trusted once validated.** Import validation defends
  against malformed and maliciously crafted *data* (XSS payloads, oversized
  files, prototype pollution attempts). It does not and cannot verify the
  *business accuracy* of an imported workbook's content — that remains the
  responsibility of whoever prepared it.
- **No transport security is applicable.** The application makes no network
  requests of its own, so there is no server-side attack surface, session
  handling, or authentication to secure — and correspondingly no protection
  against risks that only arise from network transmission, such as how you
  choose to send an exported file to someone else. Use the encrypted export
  option for that.
- **Browser and OS security are assumed.** The application relies on the
  browser's sandboxing and the operating system's file permissions; it does
  not attempt to compensate for a compromised browser or device.

If you are evaluating this application for use with genuinely sensitive or
regulated data, review [`docs/data-storage-and-privacy.md`](docs/data-storage-and-privacy.md),
the handbook chapters 33/34 and the audit documents in [`audit/`](audit/)
(in particular `18`–`27`) before relying on it.

## Verifying a download

Every release ships `SHA256SUMS`, `release-manifest.json` and an SBOM. Verify
with `sha256sum -c SHA256SUMS` (or `Get-FileHash` on Windows). If the
application shows "konnte nicht gestartet werden", the file was most likely
modified (the Content-Security-Policy then refuses to run the script) —
download it again from the official source. See
[`docs/release-process.md`](docs/release-process.md).
