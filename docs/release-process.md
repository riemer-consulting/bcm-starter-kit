# Release Process

The application itself has no build step: it is one hand-written HTML file
without dependencies. Since 2.5.0 a release nevertheless involves two small,
dependency-free Node.js tools: one that writes the Content-Security-Policy
hash into the file (`tools/build/csp.mjs`) and one that packages the release
reproducibly with checksums, manifest and SBOM
(`tools/release/build-release.mjs`). Tests run automatically in CI
(`.github/workflows/ci.yml`); publishing stays a manual step. This document
describes the full process, for maintainers and for anyone who wants to
understand how a release is put together.

## Versioning

The project follows [Semantic Versioning](https://semver.org/):

- **Major** (`X.0.0`) — a breaking change to the data model that cannot be
  migrated automatically, or a fundamental change in how the application is
  distributed or licensed. Expected to be extremely rare.
- **Minor** (`x.Y.0`) — new, backward-compatible functionality, including new
  additive schema migration steps.
- **Patch** (`x.y.Z`) — bug fixes, documentation, and packaging changes with
  no functional impact.

The authoritative version number lives in exactly one place: the
`APP_VERSION` constant inside `bcm-starter-kit.html`. The top-of-file HTML
comment intentionally does not duplicate it — see the comment there for why.
`CHANGELOG.md` must always be updated in the same commit that bumps
`APP_VERSION`.

## Pre-release checklist

Before tagging a release, verify all of the following:

1. **`APP_VERSION`** in `bcm-starter-kit.html` matches the version being
   released.
2. **`CHANGELOG.md`** has an entry for the new version, dated, with the
   correct category (Added / Changed / Fixed / Removed / Security).
3. **Self-tests pass.** Open the file, press **Ctrl+Alt+T**, and confirm all
   integrated self-tests pass. The suite reports its own current total in the
   result — this document deliberately does not hard-code that number, since
   it grows with every release and a fixed count here would just go stale
   again. No critical test may fail; the release readiness check in the
   application itself also blocks approval if one does.
4. **If the schema version changed:** confirm `CURRENT_SCHEMA_VERSION` was
   bumped, a new step was added to `SCHEMA_MIGRATIONS`, and the migration is
   purely additive. Test opening an older-schema file (or a snapshot of one)
   to confirm it migrates cleanly.
5. **No literal `</script>` inside any JavaScript string or comment.** This
   has broken the file before (see `CHANGELOG.md`, v1.6.0) — search the file
   for `</script` and confirm the only match is the real closing tag at the
   end of the file.
6. **The example workbook still imports cleanly and completely.** Import
   `examples/demo-workbook.json` into the new version and confirm the import
   reports no errors and no warnings. Then confirm the *content* actually
   arrived: 6 processes, 11 resources, 5 measures, and **9 structured
   dependencies** spread over 5 processes. Counting the dependencies matters —
   they were silently dropped on import in 2.1.0 and nothing in the import
   feedback revealed it (see `CHANGELOG.md`, 2.2.0). The dependency cluster
   view should show one critical chain (IT-Betrieb → Auftragserfassung →
   Lager & Kommissionierung).
   Note that the demo workbook deliberately produces 5 *data-quality* hints
   and 1 release blocker (an unjustified criticality deviation) — those are
   business findings about the fictional company, not import problems, and
   are expected. (Corrected in 2.4.0-dev/AP6 — this count had drifted out of
   sync with the actual demo data; re-verify it by hand if the demo workbook
   itself changes, since unlike the self-test count above, this one is not
   self-reporting.)
7. **README and documentation reflect the current feature set.** Skim
   `README.md` and `docs/` for anything that describes removed or changed
   behavior.
8. **`LICENSE` and `NOTICE` are unmodified** unless the license itself is
   intentionally changing (which would be a major, deliberate decision, not
   a routine release step). Note the filenames have no extension — links
   written as `LICENSE.txt`/`NOTICE.txt` are broken and were corrected in
   2.2.0.
9. **Encrypted files from the previous release still open.** Export an
   encrypted workbook with the *previous* release, then open it with the new
   one. This is covered by a self-test for the v1 payload format, but the
   guarantee is important enough to confirm by hand whenever anything in
   `deriveAesKey()`, `encryptWorkbookJson()`, `decryptWorkbookJson()` or
   `kdfIterationsForPayload()` changes: a lost password is unrecoverable by
   design, so an unreadable file is unrecoverable data.

## Producing the release artifacts (since 2.5.0)

Releases are built reproducibly with a script that uses only Node.js:

```sh
node tools/build/csp.mjs --write          # after every change to the <script> or <style> element
node tools/build/csp.mjs --check          # CSP hashes match script and stylesheet
git show 0d1629f:bcm-starter-kit.html > /tmp/bcm-v2.4.2.html   # reference file for the migration test
node test/run-all.mjs --legacy /tmp/bcm-v2.4.2.html            # all checks, identical to CI
node tools/release/build-release.mjs --label rc1   # or without --label for the final release
```

The release tool takes every file **from the committed state** (`git
ls-files` + `git show HEAD:<path>`), never from the working directory, and
refuses to run without a commit or with uncommitted changes to tracked files
(`--allow-dirty` exists only for local experiments and is recorded in the
manifest). Output goes to exactly one folder,
`dist/bcm-starter-kit-vX.Y.Z[-label]/` (the tool refuses foreign non-empty
output folders):

| File | Purpose |
|---|---|
| `bcm-starter-kit-vX.Y.Z.zip` | the distribution package — only allowlisted files (app, licence, docs, demo data); never `audit/`, `test/`, `tools/`, `tabletop-regie/` |
| `bcm-starter-kit.html` | the application on its own (byte-identical to the copy in the ZIP) |
| `release-manifest.json` | version, `source.commit`, `source.contentFrom` (always the git commit), `source.trackedChangesInWorkingTree`, every file with size and SHA-256, CSP hash, `builtWith` (Node.js and git version of the build machine) |
| `sbom.cdx.json` | CycloneDX 1.5 SBOM — the application has no runtime dependencies |
| `SHA256SUMS` | checksums of all of the above (`sha256sum -c SHA256SUMS`) |
| `SHA256SUMS.sig` | optional SSH signature (`--sign <private key>`), see below |

The ZIP is written with fixed timestamps and without compression, so two
builds of the same commit are **bit-identical**; `--verify` builds twice,
compares, validates every checksum against the manifest and scans the
package for forbidden paths, secrets, test markers and e-mail addresses.
The content scan covers text files only; the PDF handbook and PNG images are
checked by path and checksum, not by content. CI runs `--verify` on every
push (without publishing anything and without uploading artifacts).

### Signing (authenticity)

Checksums prove integrity, not origin. To prove origin, the maintainer signs
`SHA256SUMS` with an SSH key that is registered on their GitHub account:

```sh
node tools/release/build-release.mjs --sign ~/.ssh/id_ed25519
```

Users verify with an `allowed_signers` file. Each line contains a principal
(any identifier, for example the maintainer's GitHub login), the key type and
the public key:

```text
maintainer ssh-ed25519 AAAAC3Nza…   # public key as published by the maintainer
```

```sh
ssh-keygen -Y verify -f allowed_signers -I maintainer -n file -s SHA256SUMS.sig < SHA256SUMS
sha256sum -c SHA256SUMS
```

The principal passed with `-I` must match the first field of the line, and
`-n file` is the signature namespace used by the tool. **Status for 2.5.0:**
no signing key has been published yet, so releases are currently verifiable
for integrity (checksums) but not for origin. Publishing the key (in the
repository and/or on the maintainer's GitHub profile, where it is available
at `https://github.com/<login>.keys`) is an open step for the maintainer.
`--sign` cannot be combined with `--verify`.

Alternatively, GitHub artifact attestations can be added to a manually
triggered release workflow once the maintainer approves that change.

## Tagging and publishing

Publishing is a **manual, explicit step by the maintainer** — the pipeline
never publishes on its own.

1. Commit the version bump and changelog entry; ensure CI is green.
2. Build the artifacts as above from the committed state
   (`release-manifest.json` must show `"trackedChangesInWorkingTree": false`
   and `source.commit` must equal the commit you are about to tag).
3. Tag the commit: `git tag -a vX.Y.Z -m "vX.Y.Z"` and push the tag.
4. Create a GitHub Release from the tag, with the `CHANGELOG.md` section as
   notes, and attach **all** files from `dist/bcm-starter-kit-vX.Y.Z/`
   (ZIP, HTML, manifest, SBOM, `SHA256SUMS`, and `SHA256SUMS.sig` if signed).
   Paste the content of `SHA256SUMS` into the release notes.
5. Regenerate the handbook PDF if any handbook chapter changed
   (`node tools/docs/build-handbook-pdf.mjs`); the static check S-10 fails if
   the PDF is older than its sources.
6. Download the attached ZIP once from the release page and run
   `sha256sum -c SHA256SUMS` to confirm the published files match.

## Post-release

- Confirm the GitHub social preview image (`assets/social-preview.png`) is
  set under **Settings → General → Social preview** if it hasn't been
  already — this only needs to be done once, not per release, unless the
  image itself changes.
- Announce the release wherever relevant (repository Discussions, if
  enabled; the project website).

## What this process deliberately does not include

- **No automatic publication.** CI (`.github/workflows/ci.yml`) runs the
  static checks, the in-browser self-tests, the end-to-end, security and
  startup regression suites in Chromium and WebKitGTK, and a reproducible
  test build of the release package (`--verify`) on every push and pull
  request. It has read-only permissions, uses no third-party actions and no
  secrets, and never creates tags, releases or uploads. Tagging and
  publishing remain the manual steps described above.
- **No automated deployment** — there is no server to deploy to; the
  "release" is the file itself.
- **Firefox and real Safari are not part of CI.** They are covered by the
  manual smoke checklist in `audit/27_RELEASE_CANDIDATE_V250.md` and the
  browser matrix in `audit/23_BROWSER_COMPATIBILITY.md`.
- **Browser binaries in CI are not pinned by checksum.** Chromium comes from
  the pinned Playwright version (`test/package-lock.json`), WebKitGTK from the
  Ubuntu package repository of the runner image; the exact versions are
  logged in every CI run. This is an accepted residual risk for a test-only
  dependency (see `audit/24_CICD_SECURITY.md`).
