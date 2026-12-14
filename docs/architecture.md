# Architecture

This document describes how BCM Starter Kit is built internally. It is aimed
at contributors and anyone evaluating the codebase, not end users — see the
[User Guide](user-guide.md) for that.

Everything described here reflects the actual, current implementation in
`bcm-starter-kit.html`. Where useful, function names are given so you can
find the relevant code directly.

## Single-file concept

The entire application — markup, styles, and logic — lives in one HTML file
with no external dependencies, no build step, and no server component. This
is a deliberate design choice: the deployment artifact *is* the file. Copying
it, emailing it, or checking it into a private repository is the entire
distribution mechanism.

The trade-off is that the file is large and everything lives in one global
scope. This is considered acceptable given the goal (maximum portability,
zero installation) and is not expected to change.

## State (`STATE`)

A single, centrally defined JavaScript object holds the entire workbook:

```
STATE = {
  schemaVersion: number,
  meta: { kundenname, logo*, accent, bearbeitungsstand, version,
          vertraulichkeit, releaseWarningAcceptances[] },
  processes: [ { id, steckbrief, sixty, bia, minfaehigkeit, notbetrieb,
                 resilienz[], dependencies[], createdAt } ],
  resources: [ { id, name, kategorie, kritikalitaet, prozesse[],
                 alternative, recoveryRequirement, singlePointOfFailure, ... } ],
  massnahmen: [ { id, titel, prozessId, kategorie, prioritaet, aufwand,
                  status, entscheidungsbedarf, wirksamkeitGeprueftAm, ... } ],
  parkplatz: [ { id, beschreibung, prozessId, workshopBlock, verantwortlich,
                 termin, status, erstelltAm, abschlussNotiz } ],
  reviews: [ { id, prozessId, reviewart, geplantAm, gestartetAm,
               abgeschlossenAm, verantwortlich, status, ergebnis,
               naechsterReviewAm, massnahmenIds[], erstelltAm } ],  // since schema 13 (2.4.0-dev)
  versions: [ { nr, datum, bearbeiter, notiz, snapshot, source,
                appVersion, schemaVersion, checksum } ],
  ui: { route, processId, processTab }   // not persisted
}
```

Factory functions (`newProcess()`, `newResource()`, `newMassnahme()`,
`newParkplatzItem()`, `newReview()`, `defaultMeta()`, `defaultState()`)
define the canonical shape of each record type and are the single source of
truth for what fields exist.

### Reviews (`STATE.reviews[]`, since schema 13, 2.4.0-dev)

A review is a concrete work/history instance, not a template — each planned,
started or completed review is its own record. Its stored status is
deliberately limited to three values (`geplant` / `in_bearbeitung` /
`abgeschlossen`); due-date state ("overdue", "upcoming") is derived at read
time by `reviewDueInfo()` from `geplantAm`, never persisted as a fourth
status. This follows the same principle as `massnahmeIsOverdue()` for
measures: a fact that can be computed from an existing date is not
duplicated as separate stored state that could drift out of sync.

Reviews reference processes by ID (`prozessId`) and, optionally, measures
they gave rise to (`massnahmenIds[]`). Prioritization
(`reviewCenterPriorityList()`) is a pure sort — overdue by days overdue,
then upcoming by days remaining, then critical processes with zero review
records — with no scoring function and no fachliche Bewertung of whether a
review's outcome was adequate.

### Review cycles (`process.reviewConfig`, since schema 14, 2.4.0-dev)

Each process carries an optional, per-review-type cycle policy:
`process.reviewConfig = { prozess, bia, notbetrieb, ressourcen }`, each
entry either `null` (no policy — the default for every process, including
ones migrated from earlier schemas) or `{ intervalType, intervalMonths }`.
`intervalType` is one of `3m`/`6m`/`12m`/`24m`/`individuell`/`ereignisbezogen`;
`intervalMonths` is only meaningful for `individuell`.

`computeNextReviewDate(process, reviewart, fromDateStr)` is the single place
that turns a policy into an actual date, and it is deliberately strict: no
policy, an `ereignisbezogen` policy, or an `individuell` policy without a
valid `intervalMonths` all return `null` rather than a guessed date. This is
enforced by dedicated self-tests, since "never invent a date" is a hard
product requirement, not just a preference.

### Measures management 2.0 (`massnahmen[]` extensions, since schema 15, 2.4.0-dev)

Measures were extended additively rather than given a second, parallel
structure. New fields: `sourceType`/`sourceId`/`sourceLabel`/`reviewId`
(where a measure came from — `manuell`/`review`/`parkplatz`/`qualitaet`/
`resilienz`, plus an opaque reference to the originating record),
`erstelltAm`/`abgeschlossenAm` (timeline), `wirksamkeitPruefer` (who
checked effectiveness, alongside the existing `wirksamkeitGeprueftAm`/
`wirksamkeitErgebnis`), `wiedervorlageAm`, and `blockiertGrund`.

Migrated (pre-2.4) measures get `sourceType: 'unbekannt'` and an empty
`erstelltAm` — their real origin and creation date are genuinely unknown
and are never backfilled with a guess.

`ENUM_MASSNAHMEN_STATUS` was extended from four values
(`offen`/`in_arbeit`/`erledigt`/`zurueckgestellt`) to seven
(`offen`/`geplant`/`in_arbeit`/`blockiert`/`erledigt`/`verworfen`, plus the
legacy `zurueckgestellt`, which remains valid on import/read but is no
longer offered in the status dropdown — `MASSNAHMEN_STATUS_UI_OPTIONS`).
`massnahmeIsOpen(m)` (`status` not in `{erledigt, verworfen}`) replaced
several ad-hoc `status==='offen'||status==='in_arbeit'` checks across the
dashboard, GF view, and quality checks, so the new intermediate statuses
(`geplant`, `blockiert`) are counted consistently as still-open work
wherever "open measures" is meant.

"Done" (`erledigt`) still never implies "effective" — that distinction
predates 2.4.0 (`wirksamkeitGeprueftAm`/`wirksamkeitErgebnis`,
`massnahmeNeedsEffectivenessProof()`) and 2.4.0 only adds who checked it
(`wirksamkeitPruefer`) and a follow-up date (`wiedervorlageAm`).

Three existing conversion flows (Parkplatz → measure, Review → measure,
and the automatic resilience-check → measure generator) now stamp
`sourceType`/`sourceId`/`sourceLabel` on the measure they create; a fourth,
new one lets a quality/consistency finding (`qualityAndConsistencyCheck()`)
become a measure the same way. The review link is fully bidirectional:
`review.massnahmenIds[]` and `massnahme.reviewId` both point at each other.

### BCM Timeline (`buildTimelineEvents()`, 2.4.0-dev)

Deliberately **not** a new `STATE.timeline[]` array. The timeline is
computed on demand from data that was already being stored for other
reasons: `process.createdAt`; each review's `erstelltAm`/`gestartetAm`/
`abgeschlossenAm`; each measure's `erstelltAm`/`abgeschlossenAm`/
`wirksamkeitGeprueftAm`; and `STATE.versions[]`, including pairwise
`compareVersions()` diffs between *consecutive* versions (never all pairs —
that would double-count or miss intermediate changes).

`buildTimelineEvents()` is a pure function: it reads `STATE`, returns an
array, and never mutates anything or persists a result. An event is only
ever emitted when a genuine timestamp exists for it — a review that was
only planned (no `gestartetAm`/`abgeschlossenAm`) contributes exactly one
event, not three with two guessed dates. `TIMELINE_EVENT_TYPES` lists
every event type the timeline can produce; deliberately absent are
"measure started" and "measure blocked" — the data model has no
timestamp for either status transition, so an event for them would invent
a date rather than derive one.

`compareVersions()` gained one additive capability for this: it now also
flags a "Notbetrieb wesentlich geändert" change (comparing the operational
core fields — trigger, decision authority, the four response steps,
return-to-normal — not every free-text field, so minor wording edits don't
flood the timeline) and includes each changed process's `id` in
`processChanges` entries (previously name-only), which the timeline needs
for drill-down and process filtering. Neither change affects the existing
version-comparison UI, which only ever read `.name`/`.changes`.

`timelineEvents(filters)` wraps `buildTimelineEvents()` with process/type/
date-range filtering and returns events sorted newest-first; the view layer
(`viewTimeline()`) never talks to `buildTimelineEvents()` directly.

### Governance Dashboard (`computeGovernanceDashboard()`, 2.4.0-dev)

Answers "what does a BCM owner need to do next?" by combining AP1–AP4
outputs — no new persistence, no `STATE.dashboard[]`, no stored KPI or
priority values. `computeGovernanceDashboard()` (and everything it calls)
is a pure function: called fresh on every render of the Dashboard view,
reads `STATE`, returns a plain object, and never mutates anything. It
delegates entirely to existing functions rather than recomputing anything:
`reviewCenterData()` (AP1), `massnahmeIsOverdue()`/`massnahmeIsOpen()`/
`massnahmeIsBlockedWithoutReason()`/`massnahmeNeedsEffectivenessProof()`
(AP3), `qualityAndConsistencyCheck()` (pre-2.4), and `buildTimelineEvents()`
(AP4). A handful of small new aggregators (`massnahmeGovernanceData()`,
`openManagementDecisions()`, `changesSinceLastRelease()`,
`governanceQualityHighlights()`) only filter/group the outputs of those
existing functions — none of them introduce a second copy of any
computation.

**`governancePriorityList()`** is the deterministic core: a fixed sequence
of 11 tiers, each a plain filter+sort over `STATE`/existing predicates,
with the record's own `id` as a stable tie-breaker so identical data always
produces an identical order (verified directly by self-tests: two calls
with unchanged `STATE` must return byte-identical JSON). Tiers 1–6, 8–10
follow the task's example ordering directly; two additions were needed
against the actual data model and are called out explicitly in code
comments and `roadmap/DECISIONS.md`: tier 7 (open management decisions,
`massnahme.entscheidungsbedarf`) has no place in the original 10-item
example list despite being one of the dashboard's required questions, and
tier 11 folds in "upcoming review of a non-critical process", "blocked
measure without high relevance", and "due follow-up" (`wiedervorlageAm`)
— three items the task mentions elsewhere but never assigns a tier to.
Every entry carries a plain-language `reason` string (never just a
severity label) and an `object` describing its drill-down target, rendered
by `governanceDrilldownHtml()` — the same `{type, id, prozessId}` shape
`buildTimelineEvents()` already uses for its own drill-down, reused rather
than reinvented, extended with a `'quality'` type for findings that have
no natural single-record target.

No color, count, or ordering here is an invented score: every badge tone
(`governanceEntryTone()`) and every KPI number is a direct, transparent
read of an already-deterministic classification (overdue/blocked/missing
vs. everything else) — never a weighted or normalized index, and never a
percentage claiming "maturity" or "health".

## Rendering

Rendering is plain HTML string generation — there is no virtual DOM and no
diffing. Since 2.5.0 the generated markup contains **no inline event
handlers**: interactive elements carry JSON data attributes
(`data-on-click='[["App.deleteProcess","p1"]]'`, produced by `act()` /
`actSeq()`), and a single delegated listener set (`bindActionDelegation()`,
registered exactly once) resolves the function name against an allowlist
(`resolveAction()`: own methods of `App` plus a fixed set of globals) and
calls it with the decoded arguments. No code is ever built from strings; this
is what allows a Content-Security-Policy without `'unsafe-inline'`. `render()` rebuilds the `#app` container's `innerHTML` from
`STATE.ui` on essentially every state-changing action. This is simple and
predictable at the cost of not being the most performance-optimal approach
possible; given the data volumes involved (a BCM workbook, not a
high-frequency data stream), this has not been a practical problem.

Routing is a plain object (`STATE.ui.route` / `processId` / `processTab`)
rather than URL-based, since the whole application is a single file with no
server to route against.

## Persistence

Two independent persistence targets are tracked and reported separately via
`SAVE_STATUS`:

1. **Browser local storage**, always active, written via a debounced
   `autosave()` (500ms). Since 2.5.0 every entry is encrypted by
   `SecureStore` (AES-256-GCM per entry, AAD = vault id + entry name +
   compression flag, fresh IV per write, ordered write queue) under a
   non-extractable data key that exists only in memory while unlocked; the
   data key is stored only wrapped by a PBKDF2-derived key (`bcm_vault_v1`).
   Plaintext lives only in an in-memory mirror. Vault state that controls
   data handling (a pending migration) is itself an encrypted entry
   (`vaultstate`); a password change rotates the data key
   (`rotateVaultKey()`). See
   [`audit/19_ENCRYPTION_ARCHITECTURE.md`](../audit/19_ENCRYPTION_ARCHITECTURE.md)
   and [`audit/20_KEY_MANAGEMENT.md`](../audit/20_KEY_MANAGEMENT.md).
2. **A linked file on disk**, optional, available in Chromium-based browsers
   via the File System Access API. When linked, every change is written to
   the same file automatically. See
   [Data Storage & Privacy](data-storage-and-privacy.md) for what this means
   in practice.

Neither path involves a server or any network request.

Browser storage is shared per origin, which means two tabs with the same
workbook write to the same place. Until 2.2.0 that meant "last writer wins"
with no indication anything had been lost. `watchForeignTabWrites()` now
listens for the `storage` event — which fires only in *other* tabs — and
surfaces the conflict when another tab has actually written. Detection is
deliberately event-based rather than a heartbeat: it reports a real conflict
instead of warning pre-emptively about any second open tab, which would produce
false alarms and train people to ignore the warning. Resolution is left to the
user (both options back up the discarded version first); the application does
not attempt an automatic merge, because it has no basis for deciding which
version is correct.

## Schema versioning and migration

`STATE.schemaVersion` is versioned independently of `APP_VERSION` (the
human-readable release number). Every structural change to the data model
that has ever shipped is captured as one function in the `SCHEMA_MIGRATIONS`
registry, mapping schema version *N* to a migration function that produces
version *N+1*. `migrateWorkbook()` chains these automatically when an older
file is opened, and — critically — **never reports success unless every
required step ran and the result exactly matches `CURRENT_SCHEMA_VERSION`**.
A file with a newer, unrecognized schema version is refused rather than
opened blindly.

Every migration step is designed to be strictly additive: existing data is
preserved, ambiguous legacy values are preserved for manual review rather
than guessed at, and no migration step silently discards information.

## Security model

- **Output escaping.** All values that could originate from user input or an
  imported file and end up in HTML go through `escapeHtml()`,
  `safeAttribute()` or `safeUrl()` depending on context. Since 2.5.0 there is
  no JavaScript context for data any more (`safeJsString()` was removed
  together with all inline handlers).
- **Content-Security-Policy (2.5.0).** `script-src` allows only the SHA-256
  hash of the single application script; `default-src`, `connect-src`,
  `object-src`, `frame-src`, `worker-src`, `base-uri` and `form-action` are
  `'none'`; images only `data:`; the stylesheet only via its hash
  (`style-src-elem`). The policy is generated by `tools/build/csp.mjs` and
  checked in CI.
- **Encryption at rest (2.5.0).** See Persistence above; locked state
  renders only the vault screen and only vault/licence actions are
  dispatchable. Locking also removes overlays (workshop, GF view) and the
  command palette, whose entries call functions directly; the palette's
  keyboard shortcut is ignored while locked.
- **One validation for every path into `STATE`.** `normalizeForState()` runs
  `validateImportData()` for the workbook loaded after unlocking, backups,
  version snapshots, recovery data and the adopted state of another tab
  (own data without import size limits).
- **Import hardening.** `validateImportData()` enforces size limits, strips
  dangerous object keys recursively (prototype pollution defense), checks ID
  uniqueness, validates enum fields against allowed values, and repairs or
  rejects structurally invalid data before anything reaches `STATE`.
- **Safe URL schemes.** User-supplied links are restricted to safe schemes;
  since 2.5.0 logos are only embedded as `data:image/*` (uploaded), a logo
  address is no longer loaded.
- **Cryptography.** ID generation uses `crypto.randomUUID()` with a
  `crypto.getRandomValues()`-based fallback. The optional encrypted export
  uses AES-GCM with a PBKDF2-derived key (SHA-256, 600,000 iterations, fresh
  salt and IV per export), entirely through the browser's native Web Crypto
  API — no cryptography is implemented from scratch.

  Since 2.2.0 the encrypted payload **declares its own KDF parameters**
  (`version: 2` plus a `kdf` block). This exists so that the iteration count
  can be raised again in future without making previously exported files
  unreadable: `kdfIterationsForPayload()` reads the parameters from the file,
  falling back to the historical 250,000 for payloads in the v1 format that
  predate the block. Declared values outside a plausible range are rejected,
  so a manipulated file can neither weaken key derivation nor stall the
  browser with an absurd iteration count. Changing the parameters is
  intentionally a one-constant change (`PBKDF2_ITERATIONS`) — that is the
  designated extension point.

See [SECURITY.md](../SECURITY.md) for the full picture, including what is
explicitly out of scope.

## Import fidelity

`validateImportData()` derives the set of process fields it carries over from
`newProcess()` rather than enumerating them. This is deliberate and load-
bearing: until 2.2.0 the fields *were* enumerated separately, `dependencies`
was missing from that list, and every import silently discarded all structured
process dependencies. Nothing failed — the import reported success, and every
analysis built on dependencies simply found none.

The lesson generalises beyond that one field: **a list of field names kept in
parallel to the factory function will drift, and when it drifts the failure
mode is silent data loss rather than an error.** If you add a field to the data
model, do not add it to an import list; make sure it comes from the factory
function. The self-test *"Import erhält ALLE in newProcess() definierten
Prozessfelder"* compares the imported record's key set against `newProcess()`
precisely so that a future field is covered without anyone remembering to
extend a test.

## PDF output

Reports are assembled by `pdfSections()` into a list of `{title, render}`
descriptors, which `buildPrintRoot()` then renders into `#print-root` for the
browser's own print function. Splitting the outline from the rendering means
the table of contents and the section numbering come from one source and
cannot disagree.

There are deliberately **no page numbers**. Real ones would have to come from
the printer's pagination: the CSS margin boxes needed for that
(`@page { @bottom-center { content: counter(page) } }`) are not supported by any
mainstream browser, and the page count also depends on paper size, margins and
the scaling factor the user only picks *in* the print dialog. A number rendered
into the document would therefore be wrong routinely, and a wrong page number
in an audit record is worse than none. What the application does control is its
own sections, so those are numbered ("Abschnitt X von Y") and listed in a table
of contents — which is what page numbers are actually wanted for in this
context. See the comment block at `pdfSectionLabel()`.

## Accessibility

Because the UI is built by string concatenation, accessibility is handled at
the few places that generate markup rather than at each call site:

- `fieldInput()` and `structuredTimeFieldHtml()` emit `label for=`,
  `aria-describedby` for hints and `aria-required` themselves.
- `associateOrphanLabels()` runs after every `render()` (and on every modal)
  as a safety net: it links any `<label>` that still lacks a `for=` to the
  single form control in its `.field` container. It deliberately does nothing
  when a container holds more than one control — a guessed association is
  worse than none, so those groups are named via `role="group"` +
  `aria-label` at their call site instead.
- `openModal()`/`closeModal()` and `mountOverlay()`/`App.closeOverlay()`
  implement dialog semantics: role, accessible name from the dialog's heading,
  focus moved in, focus returned to the triggering element, Escape to close,
  and (for modals) a Tab/Shift+Tab focus cycle.
- Anything clickable is a `<button>`, not a `div` with an `onclick`. The CSS
  resets restore the previous appearance, so this is not a visual change.

`aria-current` is used for the sidebar navigation and the process tabs rather
than a `role="tab"` pattern, because arrow-key navigation between them does not
exist — announcing a role whose expected keyboard behaviour is absent misleads
more than saying nothing.

What has **not** been done: testing with real screen readers, and any formal
WCAG conformance assessment. The self-tests cover the two invariants that are
machine-decidable (every field has an associated label; no clickable element
lacks keyboard access) — they do not establish conformance.

## Self-tests

A hidden, integrated self-test suite (`runSelfTests()`, 126 tests, reachable via
**Ctrl+Alt+T** or the `#selftest` URL fragment) exercises core logic against
synthetic data only. It is designed so that running it **never mutates the
active workbook** — anywhere a function under test would normally touch
global, non-workbook state (such as the linked-file handle, or `STATE` itself
via the `withSyntheticState()` helper), that state is saved before the test and
restored immediately afterward, including on failure.

Tests are marked critical or non-critical; a failing critical test also blocks
approval in `releaseReadinessCheck()`. There is no CI runner — see
[Release Process](release-process.md).

## Release readiness check

`releaseReadinessCheck()` evaluates the current workbook against a centrally
defined table of criteria (`RELEASE_CHECK_CONFIG`), each marked as either a
hard blocker or an acceptable-with-justification warning. This gates the
transition to the "Ready for approval" / "Approved" processing status in the
UI (see the User Guide's [Release readiness](user-guide.md#release-readiness)
section). A successful approval automatically creates a new, checksummed,
immutable version — approval is not merely a label change.

## Why "functionally complete"

The application went through a long, staged development process (see
[CHANGELOG.md](../CHANGELOG.md) for the full history) that deliberately
worked through hardening, data-model, management-reporting, and release-
governance concerns in sequence, each verified against a behavioral baseline
before moving on. The result is treated as a complete, coherent whole rather
than a base to keep extending indefinitely — see the Roadmap section of the
[README](../README.md) and [CONTRIBUTING.md](../CONTRIBUTING.md) for what
that means for future contributions.
