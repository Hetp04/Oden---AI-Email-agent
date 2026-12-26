# Implementation validation

## Phase 0 — Foundation

Verified on this Apple silicon macOS development machine, December 26, 2026:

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
