# Loop Jobs — Product and engineering requirements

**Version:** 3.0 · December 27, 2026
**Status:** V1 prototype specification; the current implementation is the previous conversation action inbox and must be redesigned to match this document.

## 1. Product definition

Loop Jobs is a macOS desktop application for managing a job search after a person finds an opportunity. It is a Kanban application tracker with a message-aware workspace and an in-app assistant. It is not a job board, browser autofill tool, auto-apply service or replacement for Gmail/Outlook.

The user still discovers and submits applications on the sites they choose. Loop Jobs keeps the resulting process organized: applications, recruiter conversations, interview dates, follow-up dates, resumes, notes and offers. Gmail or Outlook remains the system that sends and receives recruiter email. Loop Jobs presents relevant threads beside the matching application and sends only through the user's connected account after explicit approval.

The product has four connected surfaces:

1. **Applications board:** the source of truth for where each opportunity is in the hiring process.
2. **Message inbox:** a central view of recruiter messages grouped by application, with reply state and next action.
3. **Company and contact directory:** searchable records that prevent the Inbox from becoming a flat list of hundreds of companies or people.
4. **Assistant:** an in-app conversation where the user can ask questions, request a draft or ask Loop Jobs to update local records. It is not a second email account and it does not create a phone number.

The product's core promise is: **see every opportunity, understand the latest conversation, and know the next action without searching across email and spreadsheets.**

### What V1 is

- A standalone desktop application.
- A focused job application tracker.
- A five-column Kanban board: **Saved, Applied, Interviewing, Offer, Closed**.
- Gmail read integration and an Outlook-ready provider boundary; Gmail is the only live provider in the first implementation.
- A central message inbox that groups connected recruiter email by application.
- An iMessage-style list/detail presentation for email conversations. It is a presentation layer over real Gmail or Outlook threads, not a new messaging network.
- A searchable company directory and contact directory. One company may have zero, one or many contacts and conversations; Loop never creates a contact just because an application exists.
- A detail view that combines application facts, the real message thread, notes and next action.
- An assistant chat that answers from local application data and connected email, creates drafts and performs approved local updates.
- Human-controlled sending from the connected Gmail account. No message is sent by inference alone.
- A reply composer that previews the formatted email in Loop and can open a provider draft in Gmail or Outlook for a final provider-rendered check before the user sends.

### What V1 is not

- No Chrome extension, browser autofill, automatic form submission or job scraping.
- No iMessage, WhatsApp, SMS bridge or Pally-style phone number.
- No public job marketplace or recruiter-facing messaging network.
- No automatic applications, automatic recruiter outreach or silent stage changes.
- No interview preparation suite, resume builder, salary analytics dashboard or broad CRM in the prototype.
- No team workspaces, shared pipelines, mobile client or hosted multi-user account.

## 2. Target user and product principles

The target user is one person actively applying for jobs and receiving recruiter or hiring-manager email from several companies. They may apply through LinkedIn, Indeed, company career pages or referrals, but Loop Jobs does not need to know which site was used to provide value.

Product principles:

1. **Board first.** The Kanban board answers “where is every application?” in one glance.
2. **Messages are evidence.** A message may update a card only when the user can open the source thread and see what caused the change.
3. **One application, one record.** The same company and role must not become several unrelated records because different emails arrived.
4. **The user's email remains authoritative.** Loop Jobs mirrors relevant email and links back to Gmail; it does not invent a parallel communication channel.
5. **Autonomous observation, controlled action.** Loop Jobs may detect, classify and suggest in the background. Sending, deleting, changing important facts or moving a card based on an uncertain interpretation requires approval.
6. **Small, useful cards.** The board contains only information needed to decide what to do next. Long threads, notes and source evidence belong in the detail view.
7. **No fake capability.** Unimplemented providers and actions must be disabled or absent, not presented as connected.
8. **Local-first by default.** Application records, settings and cached message content live in the local SQLite database. A provider or AI request is explicit and bounded.

## 3. V1 user journeys

### 3.1 First launch

1. The user sees a short explanation: Loop Jobs tracks applications and recruiter email; it does not apply on the user's behalf.
2. The user chooses **Try demo** or **Connect Gmail**.
3. Gmail authorization is completed in the system browser. Loop Jobs explains read access separately from future send access.
4. The user may enter a first application manually, paste a job URL, or select an email thread to associate with an application.
5. The user lands on the Applications board. Demo mode is visible when active.

### 3.2 Add an application manually

1. Click **Add application**.
2. Enter required fields: company and role. Optional fields include job URL, location, salary, recruiter, date applied, source and notes.
3. Choose the initial stage: Saved or Applied.
4. Save. The card appears in the selected column and the local database records an activity event.
5. The user may connect a message thread later; the application remains useful without email.

### 3.3 Create an application from email

1. Open Inbox and search recent Gmail threads.
2. Select a thread and choose **Create application**.
3. Loop Jobs proposes company, role, recruiter and dates from the message. Proposed values are editable before saving.
4. The user confirms the application record. The thread becomes linked evidence and appears in that application's conversation timeline.
5. If an existing application is a likely match, Loop Jobs proposes linking instead of creating a duplicate and shows the reason.

### 3.4 Track a recruiter reply

1. A sync finds a new message in a tracked or linked thread.
2. Loop Jobs matches it to one application using explicit thread linkage first, then deterministic sender/company/subject signals. AI may propose a match when deterministic matching is insufficient.
3. The new message appears in Inbox and the application detail timeline.
4. Loop Jobs may propose a stage change, next action, interview date or follow-up date. It does not apply the change silently.
5. The user opens the suggestion, sees the exact source text, edits if needed and approves or rejects.

### 3.5 Reply to a recruiter

1. From the application detail, Inbox or Assistant, choose **Draft reply**.
2. Loop Jobs shows the source thread, recipient, sender account and subject before generation.
3. The assistant produces an editable local draft using only the selected application context and relevant thread.
4. The user edits and chooses **Review and send**.
5. A final confirmation shows the real recipient, subject and complete body. The user clicks **Send reply**.
6. Loop Jobs disables repeated sends, reports sent/failed/uncertain delivery accurately and stores the draft/send activity. It never claims success from a local optimistic update.

### 3.6 Daily review

The Overview screen shows only actionable facts derived from current records:

- Applications needing the user's reply.
- Applications waiting for a recruiter or hiring manager.
- Follow-ups due today or overdue.
- Upcoming interviews or deadlines when the user entered or confirmed them.
- New linked messages since the last review.

The user opens a row, moves the card, snoozes a reminder, drafts a reply or marks a local task complete. “Nothing due” is shown only when the database actually has no due items; sync errors are shown separately.

### 3.7 Read and reply to a recruiter conversation

1. The user opens Inbox and selects a conversation such as `Shopify / Sarah Chen`.
2. Loop shows the real email thread in chronological order with sender, recipient, subject, timestamps, body formatting, attachments and collapsed quoted history where available.
3. The user chooses Reply. Loop opens a draft composer with From account, To, Subject, formatted body, attachments and the source thread.
4. The user can inspect the local Loop preview or choose **Open draft in Gmail** / **Open draft in Outlook** when that provider supports it. The provider preview is the final check of how the recipient will see the message.
5. The user explicitly approves and sends. Loop stores the draft and delivery result; it never turns the email into an untracked chat message.

### 3.8 Find status across many applications

The user can use the Assistant or saved views without opening every company:

- “What is my Shopify status?”
- “Who needs a follow-up?”
- “Show applications with no reply for seven days.”

Results identify the application and source messages used. The assistant returns a short answer with links to the relevant application or conversation. The full set remains searchable in Applications, Companies and Contacts.

## 4. Information model

### 4.1 Application

Required:

- Stable local ID.
- Company name.
- Role title.
- Stage: `saved | applied | interviewing | offer | closed`.
- Created and updated timestamps.

Optional:

- Job URL.
- Location and work mode.
- Salary text or normalized range.
- Source label (referral, LinkedIn, company site, email, other).
- Date saved and date applied.
- Recruiter name and email.
- Hiring manager name and email.
- Resume or cover-letter label used.
- User notes.
- Closed reason: rejected, withdrawn, accepted or other.
- Next action text and due date.
- Follow-up date.
- Linked provider threads.

### 4.2 Message

- Provider and provider message/thread IDs.
- Linked application ID, nullable until matched.
- Sender and recipient display data.
- Subject and plain-text body preview.
- Received/sent timestamp and direction.
- Read/synced state.
- Source URL when the provider supplies a verifiable URL.
- Encrypted cached body where required by the provider and privacy policy.
- Sanitized display representation that preserves safe email formatting such as paragraphs, lists, links and line breaks without executing provider HTML or remote images.
- Attachment metadata and provider download/open links when available; attachment bodies are not silently downloaded.
- Thread presentation state such as unread, needs-reply, waiting-on-other-person or no-current-action.

### 4.3 Local draft

- Application and optional provider thread.
- From account, recipient, subject and body.
- Draft status: local, ready for review, sending, sent, failed or uncertain.
- Created/updated timestamps.
- Generation source and user edits; never overwrite an edited draft without confirmation.
- Provider preview/open state when a draft was created in Gmail or Outlook; this is not a send confirmation.

### 4.4 Follow-up

- Application ID.
- Kind: user reply, waiting-on-other-person, reminder or custom.
- Due timestamp and local time zone.
- Reason and source evidence.
- Status: open, snoozed, completed or dismissed.
- Last notification and retry metadata.

### 4.5 Activity event

Records meaningful local changes such as application created, stage moved, message linked, follow-up changes, draft creation, send attempt, send confirmation or suggestion approval. Events are append-only for the local timeline and contain no invented success.

## 5. Kanban requirements

The main board has five equal-purpose columns in this order:

1. **Saved** — opportunities the user wants to pursue but has not submitted.
2. **Applied** — submitted applications with no active interview process.
3. **Interviewing** — recruiter screens, interviews or hiring assignments are active.
4. **Offer** — an offer or final negotiation exists.
5. **Closed** — rejected, withdrawn, accepted or otherwise finished.

The board must not add columns for “Needs reply,” “Waiting on them,” “Interview prep” or “Follow-up.” Those are message/action states shown as card metadata, filters and Overview rows. This keeps the job pipeline legible and avoids making the board a second inbox.

Each card shows:

- Role title and company.
- Recruiter name when known.
- Location/work mode when useful.
- Date applied or date saved.
- Last message date when a thread is linked.
- One next-action line, if one exists.
- One compact state indicator such as `Needs reply`, `Waiting 6 days`, `New message` or `Follow up Friday`.
- A message/thread icon when a real provider thread is linked.

Card behavior:

- Click opens the application detail inspector.
- Drag moves the application between stages and records an activity event.
- Keyboard users can open a Move menu from the focused card.
- A move is saved immediately for local data and shows an Undo toast for the supported time window.
- Stage changes inferred from email are suggestions, never silent moves.
- Cards have no permanently visible drag handle, source badge or generic owner badge.
- Long role/company text truncates visually while remaining available in the detail view and accessible name.

## 6. Messaging and assistant requirements

### 6.1 Central Inbox

Inbox is an iMessage-style list/detail workspace for real connected email. It groups messages by application and conversation, then renders the selected thread as a clean chronological conversation. It never creates a new phone number, SMS identity or recruiter-facing chat account. The list is not required to contain every application: it prioritizes unread, new, needs-reply and active conversations while search and filters reach older records.

List rows show company, role, participant, latest subject/preview, last message time and an action state. Selecting a row shows the conversation in chronological order, the linked application summary and available actions: open application, create/link application, draft reply, open in Gmail or Outlook, and mark reviewed.

The thread renderer must preserve the meaning of email while reducing clutter:

- Show sender, recipient, subject, timestamp and direction for every message.
- Preserve safe paragraphs, lists, links and line breaks.
- Collapse repeated quoted history and signatures by default, with an explicit expand control.
- Show attachment names and supported open/download actions.
- Sanitize HTML and block scripts, tracking pixels and remote images by default.
- Make clear that a message shown in Loop is still an email sent from the connected provider.

The Inbox must distinguish:

- **Needs your reply:** a message contains a direct question/request or the user manually marked a reply needed.
- **Waiting on them:** the user has replied or applied and no expected response has arrived.
- **New message:** a new message arrived since last review.
- **No action:** a linked thread has context but no current task.

These are labels and filters, not additional Kanban columns.

### 6.2 Assistant

The Assistant is a normal in-app chat panel. It is not iMessage, WhatsApp or a new email account. It can:

- Answer questions about applications, messages, dates and next actions.
- Find waiting or unanswered recruiter conversations.
- Summarize one selected application thread.
- Propose a local stage, follow-up or link change with evidence.
- Create or edit an application when the user asks.
- Draft a reply for explicit review.
- Open the relevant application or message.

The Assistant may be displayed as a right-side panel beside Inbox or Applications and may also have a dedicated navigation entry. It must not require one conversation per company. A user with 1,000 applications still has one assistant conversation, searchable records and targeted result cards rather than 1,000 assistant threads.

It cannot in V1:

- Send without final approval.
- Apply to a job.
- Contact a recruiter on a new channel.
- Make a hidden status change.
- Search unrelated mail when the user has not enabled that scope.

Assistant replies must identify the applications and messages used. If the answer depends on stale or incomplete sync, state that limitation.

### 6.3 Message matching

Matching order:

1. Explicit provider thread link.
2. Existing provider message ID or stable thread ID.
3. Deterministic normalized sender, company and subject signals.
4. AI proposal with visible evidence when deterministic matching is inconclusive.

Never merge two applications solely because the company name is similar. The user can unlink, link or move a message from the detail view.

## 7. Integrations and permissions

### V1 provider support

- Gmail: live read integration, selected-thread sync, local message cache and explicit send flow when the send phase is implemented.
- Outlook: provider contract and UI placeholder only; not connected in V1 prototype.
- Google Calendar: not required for the first prototype; dates may be stored locally. Calendar integration is a later phase.
- LinkedIn, Indeed, Workday and company sites: no direct integration. Users add jobs manually, paste a URL or use a confirmation email.

The provider interface remains capability-based: list threads, get thread, get changes, open original, draft/send when supported and capability metadata. Gmail-specific API shapes stay inside the Gmail adapter.

Permissions are requested separately:

- Read and list messages.
- Read selected message bodies.
- Send replies.

The UI must state what each permission enables, show the connected account, support reconnect/disconnect and never imply that disconnect deletes messages from Gmail.

## 8. V1 screens and interaction inventory

### Overview

- Shows due follow-ups, applications needing reply, waiting applications, upcoming interviews/deadlines and recent linked messages.
- Each row opens the application or thread.
- Empty, offline and sync-error states are distinct.

### Applications

- Board is default; List view is an accessible alternative.
- Board and List are two views over the same application records. Board columns are exactly Saved, Applied, Interviewing, Offer and Closed.
- Board defaults to active applications and supports counts, search, stage/action filters, saved views and progressive loading. Closed and older records remain searchable without rendering every card at once.
- Search by company, role, recruiter and notes.
- Filter by stage, action state, source and date.
- Add, edit, move, archive, restore and undo local records.

### Inbox

- iMessage-style conversation list/detail layout for real email threads.
- Search, refresh, pagination/progressive loading and last-sync state.
- Filters for All, Unread, Needs reply, Recruiters and Waiting on them.
- Select a thread, create/link an application, open original and draft reply.
- Preview the formatted draft in Loop and optionally open the provider draft in Gmail or Outlook before sending.
- Loading, no results, disconnected, permission and sync failure states.

### Application detail

- Header with role, company and stage.
- Properties, next action, follow-up date, source link and recruiter.
- Message timeline, activity timeline, notes and local drafts.
- Message rendering preserves email metadata and safe formatting; it does not display a fake SMS identity.
- Actions: edit, move, snooze follow-up, complete/close, reopen, draft reply and open original.

### Assistant

- Conversation history scoped to the user's local workspace.
- Prompt input, clear send state, loading state, error and retry.
- Suggested prompts are examples, not hidden actions.
- Every action proposal has Review, Edit, Approve or Reject.

### Connections and Settings

- Gmail account status, scopes, last sync, reconnect, check now and disconnect.
- AI consent/key configuration only when AI is enabled.
- Data export/delete local data, notification preferences and demo/live workspace separation.
- Future providers are documented but not shown as connected.

### Companies and Contacts

- Companies is a searchable directory of every company referenced by an application or linked message. It shows application count, active stages, latest activity and next action.
- Opening a company shows all roles, contacts, conversations, timeline events and notes for that company.
- Contacts is a searchable directory of recruiters, hiring managers and referrals extracted from linked messages or entered by the user.
- A company or contact can have no active conversation. Neither directory creates placeholder messages or contacts to fill the UI.

### Sidebar

The primary sidebar order is:

1. Loop Jobs wordmark
2. Overview
3. Applications
4. Inbox, with an unread/action count when available
5. Ask Loop
6. Companies
7. Contacts
8. Calendar (local interview and follow-up dates in V1; provider calendar sync is later)
9. Saved views: Needs follow-up, Interviews this week, No response
10. Settings

Ask Loop is available from the sidebar and as a contextual panel in Applications and Inbox. Connections is reached from Settings in the prototype so the navigation stays focused.

## 9. Architecture and security

Keep the existing Electron separation:

```text
React renderer → typed preload bridge → main application services
                                      ↘ SQLite
                                      ↘ provider adapters
                                      ↘ AI adapter
                                      ↘ notifications
```

- `src/main` owns network calls, OAuth, credentials, sync, SQLite and sending.
- `src/preload` exposes narrow validated commands and events.
- `src/shared` contains platform-neutral types and runtime schemas.
- `src/renderer` contains screens, components and transient UI state only.
- Domain rules for stages, matching decisions, follow-ups and send state are pure and tested once.
- Demo fixtures stay separate from live provider data.
- Email bodies, tokens, drafts and AI keys are treated as sensitive data and encrypted according to the existing security design.
- Provider content and model output are untrusted. Validate all IPC input, provider data and structured model output.
- No email is sent in CI or to a real recipient without the user's explicit final action.
- Provider drafts and previews are never treated as sent. A provider-rendered preview is only evidence that the draft was opened.

## 10. V1 implementation phases

1. **Product migration:** replace action-inbox terminology, fixtures and navigation with job application terminology; update schema and contracts without breaking secure Electron boundaries.
2. **Board foundation:** implement the five-column board, application cards, add/edit form, detail inspector, list view and local transitions.
3. **Central Inbox:** adapt Gmail thread browsing and linking to applications; add iMessage-style list/detail presentation, safe email formatting, message grouping, link/unlink and source evidence.
4. **Assistant:** add in-app assistant chat against local application data and selected messages; begin with deterministic commands and validated suggestions.
5. **Follow-through automation:** add message classification, follow-up reminders and reviewable stage/date proposals. No silent updates.
6. **Reply composer:** generate, edit, preview in Loop, optionally open a provider draft in Gmail/Outlook, confirm and send through Gmail with uncertain-send handling.
7. **Polish and acceptance:** accessibility, responsive windows, offline/reconnect, data deletion, packaging and real test-account validation.

## 11. Acceptance criteria for the V1 prototype

- A user can create, edit, move, archive, restore and search applications in the five-column board.
- A card shows the required job summary without overflowing or hiding the next action.
- A user can open a card and see its complete local record, message links and activity timeline.
- Gmail threads can be selected, linked to an application and displayed as sanitized, readable conversation content.
- Linked email is displayed as a readable conversation while preserving sender, recipient, subject, timestamps, safe formatting, attachments and quoted-history controls.
- A new linked message is visible in Inbox and detail after a successful sync.
- An assistant chat can answer from local application data and create a reviewable draft/proposal without inventing a sent message.
- A user with hundreds or thousands of applications can use Board, List, Inbox, Companies and Contacts through search, filters, counts and progressive loading without a giant unbounded scroll.
- A reply can be previewed in Loop and, when supported, opened as a provider draft for a final Gmail/Outlook rendering check before explicit send.
- Sending is explicit, recipient-visible and accurately reports sent, failed and uncertain outcomes.
- Every message-driven proposal shows source evidence and supports approve, edit, reject and stale handling.
- Demo data is labelled and isolated; future providers are not presented as live.
- The interface works at 1440×900, 1024×768 and 800×600, with keyboard alternatives for every drag or icon-only action.
- Lint, typecheck, format, unit/integration tests, production build and applicable Electron tests pass. Real Gmail acceptance is reported separately from synthetic-provider tests.
