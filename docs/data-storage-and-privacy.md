# Data Storage & Privacy

BCM Starter Kit is designed to keep your data on your own device, under your
own control, at all times. This document explains exactly how that works,
and what remains your responsibility.

## No cloud, no server, no accounts

There is no backend. The application makes no network requests of its own
once the page has loaded, embeds no analytics or telemetry, and requires no
account, sign-in, or registration of any kind. Everything happens inside
your browser.

Since version 2.5.0 there is no exception: the application loads **no**
images, fonts or other resources from the internet. Its
Content-Security-Policy only allows images embedded as `data:` URLs (such as
an uploaded logo) and blocks all network requests. A customer logo address
entered as a web address in an earlier version is kept as text in the
settings but no longer loaded; upload the logo as a file instead. (Up to
2.4.x, such an address made the browser fetch the image from that server.)

## Where your workbook lives

### 1. Browser local storage (always on, encrypted since 2.5.0)

By default, your workbook is saved automatically to the browser's
`localStorage` on the device and browser profile you're using, via a
debounced autosave. It is not synced anywhere by the application itself
(your browser's own sync feature, if enabled, is outside the application's
control).

**Since version 2.5.0 everything stored there is encrypted**: the workbook
including its version history, up to five automatic backups, recovery data
and settings. Each entry is encrypted with AES-256-GCM under a random 256-bit
data key. That key is stored only *wrapped* by a key derived from your
password (PBKDF2-SHA-256, 600,000 iterations, random salt) and exists in
plain form only in memory while the application is unlocked. Locking — via
the **Sperren** button, automatically after a period of inactivity, or by
closing the tab — discards it. What remains in storage without your password:

| Entry | Content without the password |
|---|---|
| `bcm_vault_v1` | wrapped data key, salt, KDF parameters, vault id, creation date, date of the last password change (`passwordChangedAt`), and an informational migration flag (`migration`) that no longer controls any data handling |
| `bcm_enc_*` | ciphertext only; the entry *names* (`workbook`, `autobackup_1`, `recovery_<timestamp>`, `settings`, `vaultstate`) and their sizes are visible. Entries are compressed before encryption, so the size reflects the amount of content |
| `bcm_quarantine_*` | entries that failed authentication, kept unchanged as ciphertext until you delete them |
| `bcm_workbook_v1` | a fixed placeholder telling older versions that the data is encrypted |
| `bcm_terms_ack_v…` | the licence acknowledgement flag |
| IndexedDB `bcm_workbook_handles` | the browser's handle to a linked file (shows its file name) |

**Files opened via `file://` share one storage area.** Chromium-based
browsers give every HTML file opened directly from disk the same storage
origin. Before 2.5.0 any other local HTML file could read the workbook in
clear text; with 2.5.0 it only sees ciphertext. It could still *delete* or
*overwrite* entries — tampering is detected and reported, deletion cannot be
prevented — so keep encrypted exports as backups and don't open HTML files of
unknown origin in the profile you use for BCM work.

**Forgotten password = no access.** There is no recovery key and no reset by
design. Keep the password in a password manager and make regular encrypted
exports.

Upgrading from 2.4.x: existing unencrypted data is encrypted on first start
after you set a password; plaintext copies are removed only after the
encrypted copies have been verified. See [Migration to 2.5.0](migration-v2.5.md),
including the limits regarding physically deleted data.

Two tabs with the same workbook still write to the same place. The
application notices when another tab has saved and asks which version you
want to keep, backing up the other one automatically either way. Locking and
"Für Weitergabe bereinigen" apply to all open tabs.

### 2. A linked file on disk (optional, Chromium browsers only, **not encrypted**)

On Chrome, Edge, Opera, and other Chromium-based browsers, you can link the
application to a real file on your file system via the File System Access
API (**Settings → Datei-Verknüpfung**). Once linked, every change is written
directly to that file — similar to how a desktop word processor behaves.
This file is exactly as secure as any other file on your device: protected
by your operating system's file permissions, not by the application.

Firefox and Safari do not support this API; use JSON export/import instead.

### 3. JSON export (any browser, **not encrypted**, file name ends in `_UNVERSCHLUESSELT.json`)

**Export JSON** — available both in the top bar and under **Settings → Daten &
Bedienbarkeit** — downloads a complete snapshot as a plain, human-readable JSON
file. This file contains your full workbook content in clear text — treat it
like any other sensitive document you're responsible for. It also carries no
protection against modification: anyone who can write to the file can change
its contents, and while the application will refuse structurally invalid data
on import, it cannot tell you that a plausible value was altered.

### 4. Encrypted JSON export (any browser)

**Settings → Verschlüsselter Export** produces the same snapshot, encrypted
with a password you choose (AES-GCM, key derived via PBKDF2 with SHA-256 and
600,000 iterations, a fresh random salt and initialisation vector per export,
entirely through the browser's native Web Crypto API). The password itself is
never stored, transmitted, or included in the file — if you lose it, the export
cannot be recovered by the application, the maintainer, or anyone else. A
minimum length of 12 characters is required.

Unlike the plain export, this format is also tamper-evident: AES-GCM is
authenticated, so a modified file fails to decrypt rather than opening with
altered content. (A wrong password and a modified file are indistinguishable
from the outside, so both produce the same message.)

Files encrypted by earlier versions of the application still open — the key
derivation parameters were strengthened in 2.2.0 without breaking existing
files, and this is covered by an automated test.

Use this whenever you need to send a workbook over a channel you don't fully
trust (email, a shared drive, etc.).

## What's in a JSON export

Alongside your workbook data, every new export additionally includes a small
set of provenance fields identifying the tool that created it:

```json
{
  "createdWith": "BCM Starter Kit",
  "edition": "Open Source Edition",
  "originalAuthor": "Marco Riemer",
  "projectWebsite": "https://www.riemer-consulting.de",
  "license": "Apache-2.0"
}
```

These fields carry no personal or organizational data of yours — they only
identify the software itself. They are purely additive: they don't affect
how the file is read or migrated, older files without them import exactly as
before, and stripping them out (or importing a file that never had them) has
no effect on functionality.

## Your responsibilities

- **Exported files are your responsibility.** Once you've exported a JSON
  file, a PDF, or linked a file on disk, its security depends on how and
  where you store or send it — the application can no longer help protect it.
- **Personal data.** If your workbook includes personal data (e.g. named
  contacts in resource records), you are responsible for handling it in line
  with whatever data protection obligations apply to you. The application
  never marks any field as mandatory for personal data, and a "personal
  data" flag on resources exists to help you keep track of where such data
  appears in your own workbook.
- **Sharing a workbook file.** If you send an unencrypted export or a linked
  file to someone else, they receive everything in it, in clear text. Use
  the encrypted export feature, or the **"Für Weitergabe bereinigen"**
  ("Clean for handoff") option in Settings, when that's not appropriate.
- **Handing over a device or browser profile.** "Für Weitergabe bereinigen"
  → "Nur bereinigen" removes everything this application keeps in the
  browser: the workbook, its version history, all automatic backups and
  recovery data (since 2.4.2 — earlier versions left an automatic backup
  behind). Use "Erst als JSON sichern, dann bereinigen" if you want to keep
  a copy.

## Further reading

- [SECURITY.md](../SECURITY.md) — the application's security model and its
  explicit boundaries
- [Architecture](architecture.md) — how persistence is implemented
  internally
