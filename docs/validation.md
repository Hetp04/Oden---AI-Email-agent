# Implementation validation

## Product pivot — December 27, 2026

The product specification now targets **Loop Jobs V1**, a standalone job application
tracker. The authoritative target is in `docs/requirements.md` and
`docs/ui-design-requirements.md`.

The V1 target changes the product vocabulary and primary workflow:

- The primary record becomes an **application** rather than a generic commitment.
- The primary board has exactly five columns: **Saved, Applied, Interviewing, Offer,
  Closed**.
- Recruiter email is grouped in a central Inbox and linked to an application.
- Inbox is an iMessage-style list/detail presentation of real provider email. It does
  not create an SMS identity or a separate messaging account; provider metadata and
  safe formatting remain visible.
- Assistant is an in-app chat for questions, proposals and drafts; it is not iMessage,
  WhatsApp, a phone number or a second email identity.
- The target sidebar is Overview, Applications, Inbox, Ask Loop, Companies, Contacts,
  Calendar, saved views and Settings. Ask Loop is also available as a contextual panel
  beside Applications and Inbox.
- Board and List are two views over the same applications. Search, filters, counts and
  progressive loading are required for hundreds or thousands of records.
- The user still applies on external job sites. There is no Chrome extension, browser
  autofill or automatic application submission in V1.
- Message-derived changes remain reviewable and sending remains an explicit user action.

The validation entries below record the previous Loop foundation and are historical
evidence for the secure Electron, SQLite, demo and Gmail work. They do not mean that
the Loop Jobs V1 experience is implemented. The migration must add new acceptance
coverage for application creation, the five-column board, application/message linking,
Inbox grouping, assistant review cards and recruiter reply handling before V1 is
considered complete.

## Phase 0 — Foundation

Verified on this Intel macOS development machine, December 26, 2026:

- `npm ci` completed from the committed lockfile, including the Electron binary.
- `npm run dev` built main/preload, served the renderer on loopback and launched Electron.
- Production build completed with strict TypeScript checks.
- ESLint and Prettier checks passed.
- Nine unit cases passed for bundled asset resolution and rejection of invalid origins,
  encoded traversal, malformed URLs and null bytes.
- Native Playwright smoke test passed against the production bundle without Vite:
  the heading and preload bridge rendered; Node globals were absent; the renderer
  reported OS sandboxing; CSP blocked external fetch and inline script execution;
  popups and navigation were blocked.

The navigation test listens for `will-frame-navigate`, which is blocked before
`will-navigate` can occur. Tests use a temporary Chromium profile to avoid colliding
with the development instance.

Dependency peer resolution completed without errors. npm reported zero known
vulnerabilities at installation time. Distribution packaging, signing, SQLite,
Gmail and AI have not been implemented or tested in this phase.

## Phase 1 — Demo interface

The companion UI specification is saved as `docs/ui-design-requirements.md`.
Implemented onboarding, Today, Inbox, four-column/list board, item details,
Suggestions, composer, Automations, Connections and Settings. All Phase 1 data is
synthetic and session-only; network-dependent controls are unavailable with a reason.

Verified in native Electron: create, edit, move with confirmation, snooze,
unsnooze, complete, reopen, archive, undo, edit/approve suggestion, draft preview
and session retention, disabled send, thread tracking, offline and retry states.
The two native tests and thirteen unit tests pass. Captured board screenshots at
1440×900, 1024×768 and 800×600; the narrow layout uses icon navigation and horizontal
board scrolling. No document-level horizontal overflow at those sizes.

Visual review confirms neutral tokens, compact card layout and legible metadata.
Full VoiceOver evaluation, 200% zoom and exhaustive contrast auditing remain open.
The synthetic source uses a generic mail icon rather than implying a live Gmail
connection. Real provider artwork belongs with the Gmail connection phase.

Shared item rules are pure in `src/shared/items.ts` so both demo UI and future main
services can reuse one implementation. Production CSP allows inline **style
attributes** for dnd-kit transforms but still blocks inline scripts and remote I/O.

## Phase 2 — Domain and storage

Implemented SQLite schema version 1 with WAL, foreign keys, indexed item/job queries,
transactional edits/events, version checks, compensating undo, persistent review
status, drafts and a deduplicated leased job queue. Sensitive row payloads use
AES-256-GCM with row-bound associated data; the random key is wrapped using Electron's
asynchronous OS safeStorage API. No plaintext fallback is used. Renderer commands
and results use a narrow typed bridge, Zod validation and trusted main-frame checks.
Commands return entity deltas instead of reloading the whole workspace.

Seventeen unit/integration tests pass, including stale edits, restart persistence,
absence of sensitive text in the SQLite file, duplicate reviews, job lease recovery,
weekends and both DST transitions. Three native UI tests pass, including quitting
and reopening with the same profile. The Intel package loads SQLite and displays
the encrypted demo. Apple silicon packaging succeeds, but cannot execute on this
Intel host; target-hardware verification remains outstanding.

better-sqlite3 13 supplies Node-API prebuilds for both macOS architectures, so no
Electron ABI rebuild is required. Packaging unpacks the native module and disables
redundant rebuilds. `npm run package:dir` uses the host architecture; `package:mac`
produces the requested arm64 DMG. These are unsigned development builds.

Transitive overrides pin patched tar, minimatch (only affected newer majors), and
semver releases used by the build tools. npm audit reports zero known vulnerabilities.

## Phase 3 — Gmail read implementation; live acceptance pending

Implemented system-browser Desktop OAuth with PKCE/state and a loopback callback,
encrypted configuration/tokens, reconnect identity checks, metadata-only listing
and search, selected-thread text ingestion, paginated history synchronization,
expired-cursor recovery, persistent message deduplication/jobs, single-flight polling,
wake catch-up and rate-limit backoff. Disconnect removes tokens locally and attempts
remote revocation. Late results after pause/untrack are discarded. Message bodies
are stored in individually encrypted, indexed rows and loaded on selection.

Validation on December 26, 2026:

- ESLint, strict TypeScript and production build pass.
- 27 unit/integration tests pass. Gmail cases cover loopback/state/PKCE, denied
  consent, inert HTML conversion, MIME charset/encoded headers, paginated selected
  sync, replay, interrupted cursor advancement, expired history, late untrack results,
  cancellation, revoked authorization and quota backoff.
- Four native Electron tests pass: renderer security, demo workflow/responsive
  layouts, persistence across restart and demo/live workspace isolation.
- The unsigned Intel package launches without Vite, loads native SQLite and the
  encrypted demo, and opens the Gmail configuration screen. Apple silicon runtime
  validation and signing/notarization remain pending.
- `npm audit` reports zero known vulnerabilities for the complete dependency tree.

The Gmail tests use synthetic providers. No real OAuth token exchange, account
connection, refresh-token renewal or observed incoming reply has been tested.
The Phase 3 real-account acceptance criterion remains open; follow
`docs/gmail-setup.md` before advancing the phase gate. Phases 4–8 are not complete.

Current bounded ingestion is 100 tracked threads, latest 200 messages per thread,
and 200,000 characters per message. Open in Gmail uses a connected-account subject
search until a real direct thread link can be verified. The Gmail logo is Google's
official product asset from `www.gstatic.com/images/branding/product/2x/gmail_48dp.png`.

## Cross-screen UI redesign — December 26, 2026

Redesigned the app shell, onboarding, Today, board/list, Inbox, Suggestions,
Connections, Automations, Settings and shared dialogs. Added workspace search,
sidebar collapse, clearable board filters, a semantic table view, Today complete/
snooze actions and access to saved drafts. Existing SQLite commands remain the only
write path. Demo fixtures remain isolated from live data; no dependencies changed.

Validation:

- ESLint, Prettier, strict TypeScript and the production build pass.
- All 27 unit/integration tests and five native Electron tests pass.
- The new Electron test covers workspace search and keyboard entry, dialog input
  focus and trigger restoration, list filters and reset, sidebar collapse, Today
  complete/snooze/undo, saved draft reopening, loading recovery and long text.
- Captured every main screen at 1440×900, 1024×768 and 800×600. Checked no document
  horizontal overflow at each size. Board columns intentionally scroll horizontally
  in narrow windows; the list view provides a table alternative.
- Checked Board, Inbox and Settings at 200% zoom. Sidebar navigation remains
  scrollable; no document horizontal overflow. Native captures are used at zoom
  because Chromium page screenshots crop the scaled Electron viewport.
- Inspected actual native screenshots of onboarding, board, Today, inbox, reviews,
  settings, connections, automations, detail and composer. Verified primary,
  secondary, muted, accent, warning and success text against the three neutral
  surfaces: the lowest contrast ratio is 4.95:1. This is a token check, not a full
  accessibility certification. Full VoiceOver and all-state contrast evaluation
  remain outstanding.

The test screenshots are generated under `test-results/` and are not committed.
Research links and design decisions are recorded in `docs/ui-design-requirements.md`.
No real mail was sent. This is the UI redesign and local workflow completion;
AI extraction/update integration, live sending, native reminders, real-account
acceptance and distribution milestones from Phases 4–8 are not complete.
