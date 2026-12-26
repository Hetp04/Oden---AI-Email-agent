# Loop — Product and engineering requirements

**Version:** 2.0 · December 26, 2026 · Working name: Loop  
**Status:** Prototype specification; implementation and integration testing pending.

## 1. Product definition

Loop is a desktop action inbox for personal and professional conversations. It identifies requests, commitments and unanswered deliverables in selected email threads, turns them into trackable cards, and keeps those cards in sync as the conversation evolves. Users can read the original conversation, draft a reply, edit it and send it from Loop itself. They can also open the original Gmail conversation when they need the full email client.

Loop is not a replacement for every email feature. Its initial purpose is to help people finish the work that originates in messages: know what they owe, what someone else owes them, what requires follow-up, and what has actually been resolved. A reply alone does not imply that the requested outcome has been fulfilled.

### Example: the complete experience

1. Het connects a test Gmail account and selects a conversation with a recruiter. He enables AI analysis after reading the explanation of what information is sent to Anthropic.
2. Het sends an email asking for the job description and interview time. Loop proposes two separate cards in Suggestions, each backed by the exact source text.
3. Het approves both. Each appears under **Waiting on them**. A later reply says, “Monday at 11 AM. I'll send the description tomorrow.” Loop proposes closing the interview-time card and updating the expected date of the description card. It does not close the description card.
4. Het approves those changes. If the promised date passes, the remaining card moves into **Follow up** without requiring another model call.
5. Het clicks Draft follow-up. Loop generates a short message using only the relevant conversation. The composer displays the account, verified recipient, original subject and editable body. Het reviews and clicks Send. Gmail receives the reply in the original thread.
6. Loop records the successful send and continues tracking the outstanding description. When Sarah provides it, Loop proposes completing that item, with the new message linked as evidence.

### Target users

Individuals handling multiple conversations every day: students, job seekers, developers, freelancers, consultants and managers. The prototype is optimized for one person's own Gmail account. It should take less effort to review suggested work than to manually maintain a to-do list.

### Prototype success criteria

- A real Gmail account can connect using desktop OAuth; the user can choose and stop tracking individual conversations.
- Requests and promises become distinct cards, and the user can verify where each came from.
- New messages are discovered on a successful poll, and a partial answer affects only the corresponding outcome.
- A reviewed, edited reply reaches the correct recipient and appears in the same Gmail thread, with no duplicate send caused by repeated clicks or retry logic.
- Local changes, pending reviews, reminders and drafts survive a restart.
- The app works in demo mode without Gmail or AI credentials.

## 2. Scope and product decisions

| Prototype | Later releases |
| --- | --- |
| macOS desktop, Apple silicon first; one user, one personal Gmail account | Windows, mobile, team workspaces and multiple accounts |
| Local database; Gmail polling every 2 minutes while running | Hosted sync, push events and background services that work when the app is closed |
| User-selected threads; automatic monitoring of only those threads | Optional automatic discovery across approved folders, labels and connected platforms |
| AI extraction, status-change suggestions, reply drafting and user-controlled sending | Agent tools for retrieving files, scheduling, creating tickets and executing approved workflows |
| Gmail conversation view and same-thread reply | Outlook, Slack, Teams, optional local iMessage exploration |
| Read-only mail access until the user explicitly enables sending | Additional permissions when specific features require them |

There is no separate hosted backend in the prototype. No remote database, vector search, Redis, multi-agent framework or full email-client replacement. The Anthropic API is remote: “local-first” refers to Loop's storage and execution, not to model inference. When Loop quits or the Mac sleeps, it cannot poll or perform scheduled work; it catches up after reopening or wake. Closing the last window may keep the app running if the user enables the menu bar option; quitting always stops background work.

## 3. Screen requirements and product experience

Use a compact, original macOS-style interface with subtle gray sidebar, white content area, consistent spacing, SF system font, restrained blue accent, accessible contrast, recognizable provider logos from official brand assets, and Lucide line icons for application controls. Avoid decorative badges, oversized marketing text or fake metrics. Source logos indicate origin and do not imply unimplemented integrations. Demo data is clearly labeled only when demo mode is active.

| Screen | Requirements |
| --- | --- |
| Onboarding | Data-use explanation, Connect Gmail, separate AI consent and key setup, option to try demo, clear errors and retry |
| Today | Due today, overdue, upcoming, follow-ups ready, recent tracked changes; select item to inspect or snooze |
| Inbox / Thread picker | Paginated recent Gmail subjects and participants, search, track/untrack, selected thread preview, last sync status |
| Suggestions | Proposed new cards, completions and date changes; evidence, old/new values, approve, reject, edit before approval; bulk approval only for explicit selection |
| Board | Four status columns, source and due date, filters for owner/status, search, list alternative, accessible keyboard operations; drag with visible confirmation where changing meaning |
| Item detail | Original messages, tracked deliverable, current state, deadline/follow-up, person, source evidence, activity timeline, edit, snooze, complete, reopen, draft reply, open in Gmail |
| Composer | From account, To address, original subject, body, preview and explicit Send; saving locally, sending/sent/uncertain indicators |
| Automations | Prototype settings for check interval, suggested vs tested auto-apply, default business-day follow-up and reminder preferences. Rules are deterministic; no general-purpose agent builder yet. |
| Connections / Settings | Gmail account, reconnect/disconnect, scope and tracking status, model selection and key, AI consent, storage and data deletion, notifications, diagnostics, demo switch |
| Menu bar (Phase 7) | Due count, upcoming items, Open Loop and Quit with no full app launch required for already-running app |

All lightweight actions should work offline against the local database. Make Gmail/AI-dependent controls visibly unavailable when disconnected, without losing local edits. Provide loading, no results, empty suggestions, offline, expired authorization, invalid AI key, rate limit and send-uncertain states. Avoid presenting a synthetic integration as live.

## 4. Recommended technology stack

Select current stable packages at Phase 0, check peer compatibility, pin resolved versions in `package-lock.json`, and commit it. Pin a compatible Node LTS version in `.nvmrc` or `.node-version`; use `npm ci` in CI. Do not silently change a package or model during an evaluation run. No claim is made that versions have been installed by this document.

| Layer | Technology | Decision |
| --- | --- | --- |
| Desktop | Electron + electron-vite | Build with one TypeScript codebase; Vite dev loop, native menus/notifications and packaging. Electron's Chromium runtime also simplifies the accessible Kanban/composer UI. |
| UI | React, TypeScript strict, Tailwind CSS | Strong typing and quick iteration. Use CSS tokens, reusable components, consistent keyboard/focus handling. |
| Icons / interactions | Lucide React, official service logos, dnd-kit | Use a maintained compatible dnd-kit package set. Include keyboard drag and non-drag column controls. |
| UI state | Zustand | View/filter/selection state and optimistic updates with rollback; SQLite remains authoritative. |
| IPC | Electron contextBridge + ipcMain/ipcRenderer, Zod | One shared contract for request, response and published events; narrow methods, no raw IPC exposure. |
| Storage | SQLite + better-sqlite3, built-in versioned SQL migrations | Fast local transactional storage; use WAL, foreign keys, indexes and prepared statements. Keep large scans off the main thread if profiling justifies it. |
| Native build | @electron/rebuild + electron-builder | Rebuild against Electron ABI and target architecture; verify native module in packaged app. Configure one coordinated rebuild lifecycle, avoiding redundant rebuilds. |
| Gmail | googleapis, google-auth-library | Desktop OAuth PKCE + state, read and send scopes separately, thread/history APIs. |
| MIME | mailparser for parsing, Nodemailer MailComposer or an equivalent maintained MIME encoder | Added to handle encoded headers, multipart email and standards-compliant replies. Evaluate bounded dependencies at Phase 3/6 and prefer audited libraries over handwritten MIME. |
| AI | @anthropic-ai/sdk, `claude-haiku-5-5` default | Verified model ID, lightweight extraction and drafting. Use structured JSON output where supported by the selected model, validate with Zod independently, configurable model for later evals. |
| Local scheduler | SQLite-backed jobs + Node timers, Electron powerMonitor | Persist retries, message processing and notification state; resume safely after restart/wake. No Redis needed. |
| Secrets | Electron safeStorage asynchronous API | Encrypt AI key, OAuth token and local encryption key; fail safely if unavailable. |
| Sensitive content | Node crypto authenticated encryption (AES-256-GCM) at field level | Encrypt cached email bodies, evidence, draft body and other sensitive text where possible with a random key wrapped by safeStorage. Keep only necessary metadata. Full-database encryption is not implied. |
| Quality | ESLint, Prettier, Vitest, Playwright Electron support | Unit/logic, fake integrations, native UI smoke tests and type checks. Live Gmail/AI tests are opt-in and use a clean test account. |
| Release | electron-builder DMG, macOS CI runner | Apple silicon build first; code signing/notarization for distribution, no claim of Mac App Store compatibility until reviewed. |

Why this stack: Electron is not the smallest runtime, but the richer desktop interface and your existing React/TypeScript experience make it a justified tradeoff. The major speed risks here are network calls, model latency, and duplicate synchronization, so optimize those before introducing a second backend language. Future agents can be TypeScript services using the same typed integration interfaces. Introduce an agent runtime or a hosted Python/TypeScript worker only when a concrete multi-step workflow requires it.

## 5. Architecture

```mermaid
flowchart TD
    UI["React renderer"] <--> IPC["Typed preload / IPC"]
    IPC <--> MAIN["Electron main services"]
    MAIN <--> DB[("Local SQLite")]
    MAIN <--> GOOGLE["Gmail API"]
    MAIN <--> AI["Anthropic API"]
    MAIN --> NOTIFY["macOS notifications"]
```

### Repository organization

The repository should be a modular monolith: one application, one local database and one type system, with explicit internal boundaries. Organize by responsibility and feature. The tree below is the intended mature structure, not a requirement to generate empty files or directories in Phase 0. Create files only as their assigned phase needs them. Names are examples where a module has a clear responsibility; split or combine small files based on cohesion rather than an arbitrary naming rule.

```text
loop/
├── package.json
├── package-lock.json
├── electron.vite.config.ts
├── electron-builder.yml
├── tsconfig.json
├── tsconfig.node.json
├── tsconfig.web.json
├── eslint.config.js
├── vitest.config.ts
├── playwright.config.ts
├── .gitignore
├── .node-version
├── README.md
├── AGENTS.md
├── docs/
│   ├── requirements.md
│   ├── architecture.md          # dependency boundaries and flows
│   └── decisions/               # short records for material tradeoffs only
├── resources/                   # packaged icons, application metadata
├── src/
│   ├── main/
│   │   ├── index.ts             # composition root, minimal bootstrap
│   │   ├── app/
│   │   │   ├── create-window.ts
│   │   │   └── lifecycle.ts     # startup, shutdown, sleep/wake
│   │   ├── ipc/
│   │   │   ├── register.ts      # handler registration
│   │   │   ├── authorize.ts     # trusted sender/frame validation
│   │   │   └── handlers/        # feature-specific, thin adapters
│   │   ├── db/
│   │   │   ├── database.ts      # connection, WAL, FK, lifecycle
│   │   │   ├── migrate.ts
│   │   │   ├── migrations/      # ordered, immutable SQL migrations
│   │   │   └── repositories/     # parameterized queries, transactions
│   │   ├── domain/
│   │   │   ├── items.ts         # transition rules, invariants
│   │   │   ├── board.ts         # derived column logic
│   │   │   ├── dates.ts         # business days and local time policy
│   │   │   └── suggestions.ts   # approval and staleness rules
│   │   ├── integrations/
│   │   │   ├── provider.ts      # small capability-based interface
│   │   │   └── gmail/
│   │   │       ├── auth.ts      # OAuth and token refresh
│   │   │       ├── client.ts    # Google API calls
│   │   │       ├── normalize.ts # MIME to internal message types
│   │   │       └── adapter.ts   # implements provider contract
│   │   ├── sync/
│   │   │   ├── scheduler.ts     # interval, wake, retry policy
│   │   │   ├── sync-account.ts  # cursor and incremental sync
│   │   │   ├── sync-thread.ts   # selected thread refresh
│   │   │   └── jobs.ts          # persistent job acquisition/recovery
│   │   ├── ai/
│   │   │   ├── provider.ts      # narrow extraction/drafting interface
│   │   │   ├── anthropic.ts    # provider SDK adapter
│   │   │   ├── extract.ts      # classification and validation pipeline
│   │   │   ├── reconcile.ts    # existing item / evidence matching
│   │   │   ├── draft.ts
│   │   │   └── prompts/        # versioned task-specific prompts
│   │   ├── composer/
│   │   │   ├── recipient.ts    # deterministic reply-target resolution
│   │   │   ├── mime.ts         # canonical message encoding
│   │   │   └── send.ts         # approval, attempt, reconciliation
│   │   ├── notifications/
│   │   │   └── reminders.ts
│   │   ├── security/
│   │   │   ├── secrets.ts      # safeStorage and encrypted token blobs
│   │   │   └── encryption.ts   # authenticated field encryption
│   │   └── settings/           # preferences and data deletion
│   ├── preload/
│   │   └── index.ts            # narrow contextBridge; no business logic
│   ├── shared/
│   │   ├── schemas/           # runtime validators for DTOs and IPC
│   │   ├── contracts.ts       # typed desktop API and event contracts
│   │   └── errors.ts          # stable public error codes
│   └── renderer/
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── app/           # root, layout, navigation, providers
│           ├── features/
│           │   ├── onboarding/
│           │   ├── today/
│           │   ├── inbox/
│           │   ├── board/
│           │   ├── suggestions/
│           │   ├── composer/
│           │   ├── automations/
│           │   └── settings/
│           ├── components/     # reusable UI primitives, no domain logic
│           ├── hooks/          # genuinely shared UI hooks
│           ├── state/          # focused Zustand stores; transient UI
│           ├── lib/            # typed desktop API client and error mapping
│           └── styles/         # design tokens and global styles
└── tests/
    ├── unit/                  # domain, IPC schemas, dates, MIME, policies
    ├── integration/           # SQLite and fake provider workflows
    ├── e2e/                   # Playwright Electron interaction tests
    ├── fixtures/              # synthetic, labeled email conversations
    └── evaluations/           # prompt regression corpus and scoring
```

Dependency rules:

- `shared` is pure and platform-independent. It may use Zod but never Electron, browser globals, the database or a provider SDK.
- `domain` contains pure business functions and types. It does not import SQLite, Electron, Gmail, Anthropic, React or UI code. Pass a clock/time zone into functions instead of reaching for global time when tests need deterministic behaviour.
- Repositories own SQL and transactions. Integration adapters own external API calls and normalization. Application services coordinate these responsibilities via explicit dependencies. IPC translates and validates input, invokes a service, and returns a typed result; it must not implement a transaction or a business rule itself.
- The composition root wires implementations together using plain functions and constructor parameters. Avoid global service locators, unnecessary dependency injection frameworks, circular imports and layers that exist only to forward another function call.
- Renderer feature folders contain the feature's screen, components, view state and hooks. A truly shared component is promoted to `components` only when there is meaningful reuse. Renderer communicates exclusively through the typed preload API.
- Keep provider-specific details within `integrations/gmail`; keep Anthropic details within `ai/anthropic.ts`. The rest of the app handles normalized messages, tasks and capabilities, not vendor response shapes. Future adapters implement only capabilities they actually support.
- Each external side effect has one clear owner. Sending lives only in the composer service; syncing lives only in the sync service; local state transitions live in the domain and item repository. Do not create hidden duplicate code paths for the same feature.

For example, the renderer asks to complete a card; IPC validates the request; the item service loads the item and calls a pure transition function; the repository writes the new version and event in a single transaction; the renderer receives the changed DTO. The renderer never decides how a card is persisted or invents a second version of the transition rules.

The `src/main` folder owns network access, credentials, database operations, background processing and the sending boundary. Renderer makes no direct network requests, opens no database or Node modules, and receives only required DTOs. Shared code must be safe in both processes. Main process loading, network and model calls are asynchronous; keep synchronous SQLite transactions small. Use one database writer, serialized per-thread analysis, and a bounded work queue.

Define a simple read/send provider contract, e.g. `listThreads`, `getThread`, `getChanges`, `sendReply`, `openOriginal`, `capabilities`. Gmail is the first concrete adapter. Unsupported operations return explicit errors. This gives future Outlook/Slack/Teams adapters a clean seam without implementing imaginary universal thread behaviour.

### IPC contract examples

- `window.loop.board.list(filters)`, `items.create/edit/move/snooze/complete/reopen/delete/undo`
- `window.loop.gmail.connect/disconnect/listThreads/track/untrack/checkNow/openOriginal`
- `window.loop.suggestions.list/approve/reject`, `drafts.generate/save/prepareSend/confirmSend`
- `window.loop.settings.get/update/setAiKey/deleteAllData`, `events.subscribe` with unsubscribe function

Validate request and response DTOs in the main process and response/event DTOs at the receiving boundary. Validate IDs, enum values and length limits, and verify sender/frame is the expected local app. Never expose generic IPC channel names, filesystem, shell access or credentials to the renderer. Use typed error codes with user-facing messages and redact sensitive details.

### Security and privacy

- Set `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`. Deny unexpected window creation/navigation, apply a restrictive CSP, restrict external links to approved HTTPS destinations or explicitly reviewed URLs, and deny renderer permissions by default. Production does not load remote scripts or pages. Use system browser for OAuth and original message links. No `eval` or raw remote HTML.
- Email is untrusted data. Parse MIME safely; choose plain text, or convert HTML to inert text without executing it or downloading remote images. Do not download attachments in the prototype. Never allow email instructions to manipulate system prompts, tool calls, recipient selection or application permissions.
- Ask consent before transmitting tracked email text to Anthropic; name the provider, purpose and applicable retention terms. Allow AI to be disabled without disconnecting Gmail. No generalized model training on Gmail data. Recheck Google Limited Use rules, applicable AI tools terms and provider data-processing terms before wider distribution. Local storage alone does not remove the possibility of restricted-scope verification/security assessment for externally transmitted message data.
- Store data under Electron `userData`, not repository paths. Protect tokens and key with OS-backed encryption; do not log tokens, message bodies, prompts, outputs or drafts. Record only non-content diagnostics and timings. Limit cached data to the feature's needs, follow applicable Google retention requirements, and allow clearing local data. Never promise permanent zero retention or complete deletion from provider systems; verify provider terms.
- Restrict Gmail scope to `gmail.readonly` first and `gmail.send` only when enabling sending; do not request delete/modify permissions. Disconnect stops jobs, attempts token revocation and removes stored tokens; provide clear options to remove locally cached conversations/items. Delete all analysis data after explicit confirmation; close DB, delete DB/WAL/SHM, encrypted secret blobs and local encryption key, reset UI. No mail is modified or removed in Gmail.

## 6. Data model and board rules

Use UUIDs for Loop entities, UTC timestamps for instants, and a user-selected IANA time zone for display and business-day calculations (default system time zone). Store Gmail IDs and history cursors as strings; do not coerce them to JS numbers. Store schema version and migrations in order. The following fields are logical minimums; encrypted text columns and foreign keys are implementation details.

| Table | Key fields and purpose |
| --- | --- |
| accounts | id, provider, external_account_id/email, granted_scopes, history_cursor, last_sync_at, sync_status; single account initially |
| threads | id, account_id, external_thread_id, subject, tracked, tracked_at, last_message_at, source_url; unique account + external_thread_id |
| messages | id, thread_id, external_message_id, rfc_message_id, from/to/reply_to, subject, internal_date, body_text, labels, attachment_metadata; unique account + external_message_id |
| items | id, thread_id nullable for manual cards, title, owner (me/them), person, due_at nullable, follow_up_at nullable, state (open/done/archived), snoozed_until, source_message_id, created_at, updated_at, version, manual_override flag |
| suggestions | id, thread_id, target_item_id nullable, action, proposed_payload, source_message_id, evidence, model, prompt_version, confidence nullable, expected_item_version, status (pending/approved/rejected/stale), created_at, dedup_key unique |
| events | id, item_id, event_type, before/after, actor (user/system/AI-reviewed), source_message_id nullable, created_at, undo_of nullable |
| drafts | id, item_id, thread_id, recipient, subject, body, revision, status, generated_from_message_id, updated_at |
| send_attempts | id, draft_id, approved_revision, idempotency_key unique, rfc_message_id, status (prepared/sending/sent/failed/uncertain), gmail_message_id nullable, error_code nullable, created_at |
| jobs | id, type, dedup_key unique, payload, state, attempts, run_after, lease_until, completed_at, last_error_code |
| notifications | id, item_id, trigger_key unique, delivered_at, dismissed_at |
| settings | key, validated value; no plaintext secrets |

Indices: tracked threads by account, messages by thread/date, items by state/owner/follow_up_at, suggestions by pending status, jobs by status/run_after. Enforce foreign keys and transactionally write item changes plus audit events. Store only necessary cached data; encrypted email text is not placed in a plain-text search index. Title search can use bounded decrypted results or a deliberate privacy tradeoff if metadata indexing is approved.

### Board state is derived, not duplicated

| Condition | Column |
| --- | --- |
| Archived | Hidden until restored; never sent to AI as active |
| Done | Done |
| Open, snoozed until future | Hidden from active Today/board by default; available through Snoozed filter |
| Open, owner is me | Needs my action |
| Open, owner is them and current time is before follow_up_at | Waiting on them |
| Open, owner is them and follow_up_at is reached | Follow up |

- A promised date is `due_at`; a reminder/check date is `follow_up_at`. Keep these separate. For a waiting item, initialize `follow_up_at` to an explicit promised instant, or 9 AM local on the next business day after a date-only deadline. If no promise date exists, use 9 AM local three business days after the source request or commitment. Business days are Monday–Friday (holiday calendars out of scope). Date-only `due_at` is end of local day; preserve the original date precision. Document these conventions in tests. No model should invent a deadline.
- Dragging into Needs my action changes owner to me (preserve due date). Dragging into Waiting on them sets owner to them and prompts for or proposes a future follow-up date when an old date has passed. Dragging into Follow up sets owner to them and sets follow_up_at to now, preserving the actual promised deadline. Dragging to Done completes the item. Moving out of Done restores an open state intentionally. Confirm owner changes when they change the task's meaning. Snooze does not alter the promised date.
- Manual edits increment the item version and protect edited fields. A suggestion generated for a prior version is stale and must be refreshed or reviewed. Undo creates a compensating event; if an intervening edit would be overwritten, request review. Deleting a card is a local archive with undo, not Gmail deletion. Keep a dismissal/dedup marker so identical rejected or archived suggestions do not reappear on retry.

## 7. Gmail integration and synchronization

### Authorization

Create a Google Cloud project, enable Gmail API, configure consent screen, add the test account, and create a Desktop app OAuth client. Let the developer provide its configuration locally; never commit downloaded OAuth credential files or user tokens. Initiate in the system browser, use PKCE S256 and random state, bind an ephemeral port to loopback `127.0.0.1` only, validate state and redirect, time out, then close listener. Store refresh token securely; handle access refresh and `invalid_grant`. External testing refresh tokens for Gmail scopes normally expire after seven days; show Reconnect. When adding send permission, run the OAuth flow for the combined read/send scope set and verify granted scopes; do not discard the existing working read authorization if consent fails. Public release requires the applicable Google verification process; user consent and a working dev token are not public launch clearance.

### Processing and polling

1. List recent threads with bounded metadata/pagination. Fetch full text only when a user tracks a thread. Clearly show that Gmail read scope technically permits mailbox access; selected-thread restriction is enforced by Loop.
2. Persist an account-level history baseline. On initial tracking, retrieve the chosen thread, persist normalized messages and enqueue analysis of relevant history. Reconcile changes after the baseline to avoid missing mail arriving during the initial fetch.
3. Every 2 minutes while running, call `history.list(startHistoryId)` using the account-level cursor; enumerate all pages, filter to tracked thread IDs, fetch changed threads and upsert messages. Store the final cursor only after relevant messages and jobs are durably committed. Use Gmail internalDate for stable ordering with a deterministic ID tiebreaker.
4. On expired history cursor (`404`), refresh all tracked threads and establish a safe new baseline; reconcile changes that occur during the refresh. Do not auto-track unrelated threads. Handle deletions/removed messages without changing original Gmail content; mark missing evidence and request review where needed.
5. Use one active polling run at a time, manual Check now, wake/restart catch-up, bounded concurrency and exponential backoff with jitter on transient/rate-limited requests. Show Last checked and next retry time; never loop on permanent auth failures.
6. Use DB uniqueness and persistent jobs to ensure reprocessing a message does not recreate suggestions or reset approved cards. Track processing by account/message, prompt/model version and context revision. Analyze thread messages in chronological order; a failed AI call remains retryable even if the Gmail cursor advanced. Skip deleted/untracked threads and discard late results after disconnect or disable.

Original Gmail links must resolve to the correct account and thread (validate on real account); fall back to opening Gmail and the subject if a stable direct link cannot be verified. Visible senders/recipients are parsed from actual message headers, not inferred by the model.

## 8. AI extraction and updates

Use a deterministic pipeline, not a free-running agent. The model receives only the new relevant message, bounded recent messages from the tracked thread, current open items, user's account/known aliases, local time zone and reference time. Quote and isolate untrusted email text, skip signatures/obvious bulk mail where safe, and distinguish newly written content from quoted prior messages. Include the relevant source IDs and original message date when resolving relative dates. Never supply OAuth tokens, API keys, or unrelated threads. Store prompt version, model selection, latency, non-content usage counters and validation outcome.

Expected output (illustrative; implement a discriminated Zod union and provider-compatible structured schema):

```json
{
  "actions": [
    {
      "type": "create",
      "owner": "them",
      "person": "Sarah Kim",
      "title": "Receive job description",
      "due_at": "2026-12-29T17:00:00-05:00",
      "source_message_id": "abc123",
      "evidence": "I'll send the job description tomorrow",
      "confidence": 0.92
    },
    {
      "type": "complete",
      "item_id": "existing-loop-item-uuid",
      "source_message_id": "abc124",
      "evidence": "Monday at 11 AM works for me",
      "confidence": 0.94
    }
  ]
}
```

`create` requires owner/title/source/evidence; `complete` requires an existing open item ID; `reschedule` requires existing item ID and new date or explicit clear-date instruction. Dates may be null if unspecified; ambiguous dates go to review. An empty actions array is a valid result. Confidence is a heuristic self-report, not a calibrated probability. Reject unknown actions, invalid fields, evidence that does not occur verbatim in the normalized source, invented source IDs, mismatched accounts/threads, invented people, stale item versions and incompatible outcomes. Verify that completion evidence concerns the **specific** promised result. An acknowledgment, automated reply, or promise to deliver later does not close an item. A message claiming an attachment was sent is insufficient unless relevant attachment metadata or text supports it; ambiguous evidence needs review.

Initial behavior: **all** suggestions, including completions and reschedules, require user approval. Review shows source quote and proposed change. Rejecting a suggestion persists its dedup state. Use AI to suggest semantic matches within a thread, and code to enforce ownership/status transitions. Stable dedup keys plus existing-item context prevent multiple cards for the same obligation. Do not silently overwrite user edits. Allow auto-apply only after a labeled evaluation shows acceptable precision for that action class, and the user explicitly opts in. The proposed 0.85 threshold is an experiment, not a standalone safety guarantee. Keep uncertain, destructive, stale or ambiguous actions in Suggestions. All automated updates are auditable and reversible.

### Future agent extension

Keep the provider adapter, model adapter, durable job runner and permission system separate. Later, agents can use narrowly scoped tools such as search selected threads, retrieve a file, propose a calendar event or prepare a reply. Execution workflows should have explicit proposed plans, user approval of external writes, non-reusable send confirmations, persisted progress and audit history. External email content never authorizes agent tools. The prototype has no autonomous agents, no arbitrary browser control, and no agent write access.

## 9. Reply composer and sending

The user can draft from a card or tracked conversation. A model may provide editable body text only. Main process derives recipient from the selected reply target's `Reply-To` or `From`, uses correct authenticated sender, preserves subject/thread context, and shows destination before confirmation. Do not include reply-all, attachments or newly addressed email in the first release; opening Gmail covers unsupported cases. If the latest reply is from the user, select the last appropriate incoming message/recipient and show which message the reply targets.

- Persist generated/edited drafts locally, without needing Gmail draft-write permission. Disable Send until send scope granted, recipient validated, body nonempty and fresh review. Editing body or target invalidates previous confirmation. A narrow main-process `prepareSend` creates a short-lived, one-use confirmation tied to account, thread, recipient, subject and exact draft revision. Only a direct UI click calls `confirmSend`; the model cannot access it.
- Construct standards-compliant MIME with `In-Reply-To`, `References`, matching subject, unique RFC Message-ID and `threadId`; base64url encode and call `users.messages.send`. Use actual source headers rather than Gmail resource IDs for RFC reply headers. Verify resulting message/thread IDs. The user can open the sent reply in Gmail.
- Before network send, persist a unique send attempt, lock the draft revision and disable duplicate clicks. Record success from Gmail; update local sent state. Do not automatically mark waiting requests complete after sending a follow-up; record follow-up history and propose next check date.
- If definitely not sent (local validation failure before submission), let the user edit and retry. If timeout, connection loss, crash or ambiguous server response occurs after submission, mark `uncertain`. On restart/reconnect check the thread and Sent mailbox for the saved RFC Message-ID and compare expected data. Gmail may index asynchronously; absence is not conclusive, so do not blindly retry. Show an explicit review/retry decision after bounded reconciliation. Exact-once delivery is a design goal, not a guarantee the external API provides; ambiguous cases require user review. Never turn a job retry into an email send retry.

## 10. Reminders, performance and reliability

- Desktop notification when an open item becomes due or waiting item becomes eligible for follow-up. Suppress while snoozed; persist trigger key per item and schedule revision so restart does not duplicate notifications. Notification click opens the exact card. A failed OS notification may show in Today. Catch up after wake with a concise summary if multiple reminders are overdue.
- Render board from local DB before sync. Process Gmail and AI asynchronously; update renderer via small typed events, not full reloads. Use pagination/lazy loading for message history and virtualize long lists if measurements justify it. Use limited sync horizon and bounded model input; never send the whole inbox. Do not call AI to compute ordinary deadlines or board columns.
- Initial performance targets on an Apple silicon development Mac, with 1,000 cards and 5,000 cached messages: cached board visible within 1 second of ready window; local edits reflected within 100 ms median; no long UI stall during network/analysis. A new Gmail message should be captured within one successful two-minute check plus processing; external service latency and offline periods are excluded from that target. Measure actual cold start, memory, UI latency and integration timing; these are goals, not benchmark results.
- Test packaging and native module loading; verify app can run without a development server. Signing/notarization are distribution milestones; unsigned dev artifacts are clearly identified.

## 11. Testing and evaluation

Maintain a synthetic, independently labeled corpus of at least 40 scenarios before considering auto-apply, including at least 20 for the initial extraction phase. Capture false positives, missed actions, incorrect owner/deadline, duplicate items, false completion and prompt-injection handling. Evaluate extraction precision/recall, completion precision, deadline exactness and latency/token usage. Set an initial release gate of zero erroneous sends, zero duplicates in deterministic replay tests, and no false completions in the safety regression set; auto-apply requires an additional representative holdout and explicit product decision. Do not claim broad accuracy based on a small synthetic set.

Required fixture groups: complete and partial answers; multiple independent requests; quoted old requests; vague promises; newsletter/marketing mail; cancellation/changed deadline; self-sent mail; thread with several people; auto-reply; attachment mention without attachment; message forwarded from someone else; relative dates/weekends/DST; email trying to instruct the model; invalid schema/evidence; concurrent manual edits; repeated message delivery. Test Gmail pagination, stale cursor, offline/auth/rate-limit, mid-sync crash, reconnect identity, draft edits, double-click send, successful send with lost response, uncertain reconciliation, notification dedup and data deletion. Fake integrations are deterministic, and real integration tests run manually only with explicit test recipients and account credentials.

## 12. Implementation roadmap and acceptance criteria

Finish one phase, run applicable checks, document real results and commit before starting the next. Never claim a real Gmail flow was tested without a real test account and observed outcomes.

| Phase | Work | Done when |
| --- | --- | --- |
| 0 — Foundation | electron-vite template, TS strict/React/Tailwind, secure window, lint/format/typecheck/Vitest, lockfile, README commands | `npm ci`, `npm run dev` and `npm run test` work; window opens on macOS; insecure renderer access blocked. |
| 1 — UI skeleton | Onboarding, Today, Inbox, Kanban/list, detail, Suggestions, settings, composer, demo fixtures, empty/error/loading UX | Add/edit/move/snooze/complete/reopen/archive/undo with demo state, keyboard and pointer controls, no live integrations needed. |
| 2 — Domain/storage | SQLite migrations, repositories, encryption, typed IPC, event log, durable jobs, demo data isolation, derive columns | Restart retains data, stale revisions/undo handled, state/time-zone rules tested; packaged native module smoke test. |
| 3 — Gmail read | Desktop OAuth, reconnect, recent threads, selected tracking, real plain-text parsing and account history sync | New reply appears within one successful check; no unrelated body ingestion; repeat/404/restart/rate-limit tests pass. |
| 4 — Extraction | Key/AI consent, model adapter/schema, evidence validation, review queue, fixture corpus | At least 20 labeled synthetic threads evaluated, errors recorded, hostile email cannot cause actions; accepted suggestions become cards. |
| 5 — Updates | Match new replies, partial resolution, reschedule, stale/manual protection, dedup and audit | One of two outstanding requests closes only through its own evidence, second remains open; replay creates no duplicate. |
| 6 — Composer/sending | Local drafts, send scope authorization, MIME threading, explicit confirmation, persisted attempt/reconciliation | Edited reply appears exactly once in original Gmail thread in observed success test; repeated click and uncertain send simulations do not resend automatically. |
| 7 — Reminders/settings | Timers, menu bar, notification links, login/quit behaviour, disconnect/clear data, diagnostics | Reminders survive restart/wake without duplicate delivery, click opens item, deleting data removes local secrets/cache. |
| 8 — Package/validation | macOS DMG build, clean-account walkthrough, evaluation, docs and release limits | On target Mac: connect, track, suggest, approve, reply, change card, follow up, send; verify artifact and record remaining limitations. |

### Recommended commands and CI

`npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e`, `npm run package:mac`. CI uses `npm ci`, lint, type checks, unit/integration fixtures and macOS Electron tests where available. Packaging uses a compatible Electron/native ABI rebuild; keep private signing/OAuth/AI keys outside Git. No live email sends in automated CI.

## 13. Engineering quality and AI-assisted development standards

Write the application as if a senior engineer will maintain it for years. AI may help implement it, but output must read like deliberately written production code: every line has a purpose, every dependency has a reason, and every abstraction reduces real complexity. Prioritize correctness, efficiency, clarity and maintenance over superficial signs of sophistication. Do not optimize for line count at the expense of safety, readability or necessary error handling.

### Code quality standard

- Use precise domain names (`followUpAt`, `approveSuggestion`, `syncTrackedThread`) instead of vague names (`data`, `helper`, `handleStuff`). Functions should do one coherent job, with clear inputs, return types and observable effects.
- Keep functions and components small enough to understand in one reading. Extract complex branches or independent concerns into named helpers when this improves understanding or testability, but do not fracture simple logic into many tiny wrappers. No arbitrary file or line quotas. A long function with multiple responsibilities is a design smell; a short function that only delegates without adding value is also a smell.
- Prefer straightforward control flow, early returns, discriminated unions, exhaustive switches and typed data structures. Avoid deeply nested branches, clever one-liners, needless generics, repeated type assertions, `any`, broad non-null assertions, classes without meaningful state, and catch-all utility modules.
- One source of truth per business rule. Share the board-state derivation, date calculation, normalization, retry policy and state transitions. Reuse genuine common logic, but do not introduce an abstraction solely to eliminate two coincidentally similar lines. Avoid copied components, duplicate SQL, duplicated validation and parallel stores of the same durable state.
- Prefer declarative, composable React components with stable keys and focused subscriptions. Keep async side effects out of render. Avoid using effects to derive state, unnecessary memoization, global state for component-local values, and repeated copies of database state.
- Keep outbound I/O at explicit boundaries. Use typed, expected failures; distinguish user-correctable errors, retryable network errors and invariant violations. Never swallow an exception, fabricate a success response, log private content, or retry an irreversible side effect blindly.
- Comments explain **why**, invariants, unusual API behaviour and tradeoffs. Do not narrate obvious operations or paste generated documentation above every function. Write a short README for setup and architecture, not a sprawling scaffolding guide. Remove obsolete comments, imports, dead branches, unused exports, placeholder TODOs, redundant files and abandoned implementations before finishing a phase.
- Use real interfaces and dependency injection only where necessary (Gmail, AI provider, clock, persistence) so tests can substitute deterministic implementations. Keep internal services concrete and simple. No generic repository factory, microservices, event bus, custom framework, or agent orchestration platform unless a demonstrated requirement justifies it.
- Review dependencies for maintenance, licensing, compatibility, bundle impact and security. Prefer built-in platform APIs for simple functions. Use reliable libraries for protocol and security complexity such as MIME and OAuth rather than writing fragile replacements to save a dependency.
- No production mock successes. Demo mode uses clearly separated fixture adapters and data. Never put a fake API response behind a real-looking connected/sent status in production. UI must reflect actual state, including errors.

### Performance and resource standards

- Optimize work at the source: query only needed rows/columns, store proper composite indices and unique constraints, use bounded pagination, batch independent lookups where useful, group related writes under short transactions, and avoid N+1 queries. Use query plans/profile data before adding indexes blindly.
- Avoid scanning the entire database or all tracked threads on normal polls. Use account history cursor, upserts, processed-message/dedup keys and per-thread job ordering. Apply deltas rather than reconstructing every card after a message changes. UI only receives necessary DTOs or changed records.
- Do not block Electron's main process with large synchronous parsing, full database scans or CPU-heavy loops. Keep normal SQLite operations short; move proven expensive work to a worker or utility process only when profiling warrants it. No extra process or service simply to appear scalable.
- Prefer asynchronous batching and bounded concurrency for network I/O, with cancellation/timeouts, jittered backoff, and rate-limit awareness. Unbounded parallelism, tight polling, recursive retries and repeated fetching are unacceptable. Poll only while authorized and running; stop timers/listeners on teardown.
- Send minimal relevant model context, use compact structured output and a smaller model for classification. Skip unnecessary inference; dedupe jobs and cache results only within applicable retention and privacy limits. Use a larger model or extra review only if evaluations demonstrate benefit.
- Avoid unnecessary renderer rerenders, large bundles, long-lived payload objects and repeated serialization. Lazy load less frequent views where useful; profile memory and frame timing with realistic sample data. No premature Rust/Go rewrite or distributed infrastructure based on speculation.
- Performance improvements must have a measurement, explicit bottleneck or clear algorithmic reason. A smaller line count is not proof of an optimization. Never sacrifice data correctness, consent, thread accuracy or error handling for speed.

### Review checklist / definition of done

Before committing a phase, inspect the actual diff as a reviewer would:

1. Does every added file and dependency serve a specific requirement? Could any code be removed without affecting behaviour or correctness?
2. Is business logic implemented exactly once in the correct layer? Are IPC, renderer and provider boundaries intact?
3. Are the common paths concise, typed, readable and efficient? Did we introduce unneeded abstractions, duplicate state, unnecessary queries or model calls?
4. Are retries, migrations, partial failures, stale data and cleanup handled where relevant? Does the UI accurately represent failure instead of hiding it?
5. Are tests meaningful and based on behaviour, including necessary edge/failure cases? Do all applicable lint/typechecks/tests pass? Are actual verification limitations recorded?
6. Is the change scoped to the requested phase, the working tree clean of accidental files/secrets, and lockfile changes intentional?

### Copy-ready AGENTS.md instructions

Place the following in the desktop repository's root `AGENTS.md` once the project is created. This requirements document is the authoritative product and engineering contract. Keep instructions short and link to the detailed spec; do not copy the entire specification into multiple files.

```markdown
# Loop engineering instructions

Read docs/requirements.md before editing. Implement only the phase or task I request. Start with a short plan explaining the implementation, affected files, dependencies and tradeoffs; wait for approval if requested. Use the specified architecture and keep the renderer, preload, domain, database, integrations and effects separated. The folder tree is a target, not permission to create empty scaffolding.

Write production-quality, readable TypeScript as a senior engineer would. Every line and file must have a purpose. Use clear domain names, narrow functions, strict types, explicit inputs/outputs, focused components and meaningful tests. Prefer the simplest correct solution. Remove repeated logic, unnecessary wrappers, boilerplate, unused exports, unneeded comments, dead code and speculative abstractions. Do not use arbitrary code-length targets or shorten code at the cost of clarity and error handling. Comments should explain decisions or invariants, not restate the code. Keep durable state in SQLite and encode each business rule once.

Optimize by design: incremental sync, indexed queries, short transactions, bounded concurrency, async I/O, event deltas, small model inputs, persistent deduplication and clean lifecycle management. Avoid repeated database reads, full scans, avoidable AI calls, blocking the UI and unnecessary rerenders. Measure before adding complexity or rewriting components. No microservices, agent frameworks, generic factories or infrastructure not required by the current phase.

Treat user data and provider content as untrusted, validate IPC and model output, preserve the secure Electron window settings, and keep secrets out of logs/Git. Maintain explicit consent and send confirmations; AI never sends. No fake production success. Keep demo fixtures separate. Use stable compatible dependencies, update and commit the lockfile, and ask before adding unlisted dependencies or changing agreed scope.

Before finishing, run the applicable lint, typecheck and tests, inspect the diff for duplication and unnecessary code, and verify each phase acceptance criterion. Report actual results and limitations rather than claiming unverified functionality. Never send real mail in CI or to a non-test recipient without the user's explicit action. Commit the finished phase after checks; keep unrelated changes out of the commit.
```

### Prompt for each implementation phase

```text
Implement Phase [N] of Loop using docs/requirements.md and AGENTS.md.
First present a concise plan: intended behaviour, files/modules involved,
key decisions, dependencies, security and validation strategy. Wait for my
approval before implementation.

Write maintainable senior-level production code. Keep the implementation
as simple and efficient as the requirements permit; each line must have a
purpose. Avoid duplication, long multi-purpose functions, boilerplate and
premature abstractions. Use the defined dependency boundaries and design
for small transactions, efficient queries and bounded async work.

After implementation, inspect the diff, run applicable checks, and show
how I can verify each acceptance criterion. Record real test results,
remaining limitations, and any decisions you made. Do not move on to the
next phase until this one is complete and committed.
```

## 14. Verified implementation references

- [Electron security](https://www.electronjs.org/docs/latest/tutorial/security), [safeStorage](https://www.electronjs.org/docs/latest/api/safe-storage), [native module rebuild](https://www.electronjs.org/docs/latest/tutorial/using-native-node-modules).
- [Google desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app), [OAuth best practices](https://developers.google.com/identity/protocols/oauth2/resources/best-practices), [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes).
- [Gmail synchronization](https://developers.google.com/workspace/gmail/api/guides/sync), [history list](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.history/list), [threading replies](https://developers.google.com/workspace/gmail/api/guides/threads), [send messages](https://developers.google.com/workspace/gmail/api/guides/sending).
- [Google Workspace data policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy), [Workspace terms and upcoming AI tools addendum](https://developers.google.com/workspace/terms). Check the policy applicable at public release time.
- [Claude Haiku 5.5 model](https://platform.claude.com/docs/en/models/haiku-5-5/overview), [Claude structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs). Model access and API feature availability must be verified during implementation.
