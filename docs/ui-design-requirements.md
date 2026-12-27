# Loop Jobs — UI and design requirements

**Version:** 2.0 · December 27, 2026
**Companion to:** `docs/requirements.md`
**Scope:** V1 prototype for a standalone job application tracker with a Kanban board, central recruiter-message inbox and in-app assistant.

## 1. Experience direction

Loop Jobs should feel like a calm, high-quality desktop utility for a stressful process. It is a focused system for knowing where applications stand, which real email conversation needs attention and what to do next. Take broad inspiration from Notion's clarity, Apple's native desktop hierarchy and OpenAI's restrained product surfaces, while using original layouts, copy and components.

The interface is **board-first and message-aware**:

- Applications is the primary destination.
- Inbox presents real Gmail/Outlook messages in an iMessage-style list/detail layout grouped by application and conversation.
- Assistant is an in-app chat for questions, drafts and approved updates.
- The board remains the visual source of truth; Inbox and Assistant provide context and actions.

Do not design this as a generic AI dashboard, sales CRM, job-board marketplace, interview-prep suite or email replacement. Do not use purple gradients, decorative sparkle icons, fake metrics, large empty hero panels, stock illustrations or unimplemented provider logos. Do not turn every company into a separate assistant chat or show hundreds of contacts in the Inbox at once.

V1 is a local macOS desktop prototype. It has no Chrome extension, iMessage interface, WhatsApp interface, phone number, browser autofill or automatic application submission.

## 2. Brand, language and voice

Working name: **Loop Jobs**. Use the existing Loop wordmark treatment with a simple loop mark; do not copy another product's logo. The word “Loop Jobs” should appear in the app shell and onboarding, while business logic uses stable IDs rather than hard-coded display strings.

Voice is concise, calm and specific:

- “Add application”
- “Needs your reply”
- “Waiting for recruiter”
- “Draft follow-up”
- “Open in Gmail”
- “Review change”
- “Nothing due today”

Avoid “AI magic,” “crush your job search,” “all caught up” when sync failed, exclamation marks, unexplained confidence scores and copy that suggests Loop applied on the user's behalf.

## 3. App shell and navigation

Use a native-feeling Electron window with macOS traffic lights, a 64 px titlebar/drag region and a minimum usable size of 800×600. Initial target is 1440×900. Persist window size and recover an off-screen window. All interactive controls must be outside the drag region.

Sidebar order:

1. Loop Jobs wordmark.
2. **Overview**
3. **Applications**
4. **Inbox** with a real unread/action count when available.
5. **Ask Loop**
6. **Companies**
7. **Contacts**
8. **Calendar** for local interview and follow-up dates.
9. A divider.
10. **Saved views:** Needs follow-up, Interviews this week, No response.
11. **Settings**

Ask Loop is available as a sidebar destination and as a contextual right-side panel in Applications and Inbox. Connections is reached from Settings. Do not show interview-prep, analytics, automations or future providers as primary V1 destinations. Calendar is local in the prototype; provider calendar sync is later.

The selected navigation item uses a quiet neutral surface, a clear text/icon state and visible keyboard focus. The content header contains the page title, a contextual search or filter control and no more than one primary action. Use a collapsible sidebar or icon navigation at narrow widths without hiding labels from assistive technology.

## 4. Design tokens

Define semantic CSS variables once and consume them from components. Do not repeat arbitrary color literals.

| Token              | Value     | Use                                   |
| ------------------ | --------- | ------------------------------------- |
| `canvas`           | `#F7F7F5` | App background                        |
| `surface`          | `#FFFFFF` | Cards, panels and inputs              |
| `surface-muted`    | `#F3F3F0` | Board column bodies and grouped areas |
| `surface-header`   | `#ECECE9` | Board column headers                  |
| `surface-hover`    | `#ECEDEB` | Hover background                      |
| `surface-selected` | `#E8EDF5` | Selected rows/cards                   |
| `border`           | `#D9DCD8` | Visible borders and dividers          |
| `border-subtle`    | `#E8E9E6` | Low-emphasis separators               |
| `text-primary`     | `#242424` | Titles and essential content          |
| `text-secondary`   | `#555650` | Supporting content                    |
| `text-muted`       | `#6B6C66` | Tertiary text where contrast passes   |
| `action-primary`   | `#292929` | Primary button                        |
| `accent`           | `#315F9B` | Focus, links and selected controls    |
| `accent-soft`      | `#E7EEF8` | Informational state                   |
| `success`          | `#246B42` | Offer/sent/completed meaning          |
| `success-soft`     | `#E9F4ED` | Success background                    |
| `warning`          | `#805114` | Follow-up attention                   |
| `warning-soft`     | `#FCF2DF` | Follow-up background                  |
| `danger`           | `#A5302D` | Errors and destructive actions        |
| `danger-soft`      | `#FAECEA` | Error background                      |
| `focus-ring`       | `#315F9B` | 2 px keyboard ring                    |

Color must never be the only status signal. Every state also has text, an icon or a position. Normal text targets 4.5:1 contrast; boundaries and large text target 3:1. Verify disabled controls and state pills against every surface.

## 5. Typography, spacing and controls

Use `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Use a 4 px spacing base: 4, 8, 12, 16, 24, 32, 48.

| Role          | Size/line height | Weight  |
| ------------- | ---------------- | ------- |
| Page title    | 24/30            | 600     |
| Section title | 16/22            | 600     |
| Card title    | 14/20            | 600     |
| Body/control  | 14/20            | 400–500 |
| Metadata      | 12/17            | 400–500 |
| Label         | 12/16            | 600     |

Use 32 px page padding on roomy windows and 20–24 px at narrow widths. Sidebar width is 224 px. Standard control height is 36 px; primary controls target 40 px. Use 8 px card radius, 6 px small-control radius and 12 px dialog radius. Prefer a 1 px border over a shadow. Respect larger text and reduced-motion settings.

## 6. Component rules

### Buttons

Use one primary action per local region. Primary buttons are dark with white labels; secondary buttons have a white surface and visible border; tertiary buttons are text/icon actions. Every button has default, hover, pressed, focus-visible, disabled and loading states. Async controls preserve their width and do not claim success before completion.

### Inputs

Labels are visible. Placeholders are examples only. Inputs have a white surface, visible border, 8 px radius, focus ring and clear error text. Dates display in the user's local time zone. Long text fields preserve line breaks. Password/key fields mask saved values and never echo secrets into logs or the UI.

### Status pills

Pills are text-first and compact. Use stage text (`Saved`, `Applied`, `Interviewing`, `Offer`, `Closed`) and action text (`Needs your reply`, `Waiting 6 days`, `New message`, `Follow up Friday`). Pills are not interactive unless their name, focus and keyboard behavior make that explicit.

### Cards

Cards are white with a subtle border, 12–16 px padding and 8–12 px radius. Hover changes the border/surface quietly; focus has a 2 px ring. Do not show a permanent drag handle. The overflow menu contains Open, Move, Edit, Archive and other supported actions. Use real provider artwork only for a connected provider; use initials or a generic person icon when no photo exists.

### Detail inspector

On wide windows, open a 440–520 px right-side inspector without navigating away from the board. On narrow windows, use a full-width detail route or overlay. Trap focus in dialogs, restore it to the trigger and support Escape. Keep the header, primary action and close control visible while the body scrolls.

## 7. Screen requirements

### 7.1 Overview

Header: “Overview” plus the local date. Show four compact sections derived from real data:

- **Needs your reply** — messages/questions requiring user response.
- **Waiting on them** — submitted applications or replies with no expected response yet.
- **Follow-ups due** — local follow-up dates due today or overdue.
- **Recent messages** — newly linked recruiter messages.

Each row includes company, role, recruiter, short reason, timestamp and Open action. Do not show invented totals or generic productivity scores. Empty state says “Nothing needs attention today” only when sync is healthy; a sync error appears separately.

### 7.2 Applications board

The board is the primary V1 screen. Header controls are: Add application, search, filters and Board/List view.

Board and List are two views over the same records. Board defaults to active applications and shows live counts in each column. It must support progressive loading or virtualization, so a user with 1,000 applications does not receive 1,000 cards in one unbounded render. Closed and older records remain available through search, filters and the Archived saved view.

Columns, in order:

1. **Saved**
2. **Applied**
3. **Interviewing**
4. **Offer**
5. **Closed**

Each column is a quiet stack with a slightly darker header and light body. Header contains the stage name and live count. Column bodies have a reasonable minimum drop area and grow with content; they do not become huge empty gray panels.

Card layout:

```text
Product Designer
Northstar
Jamie Park · Recruiter
Applied Jan 20 · Remote
Needs your reply
```

The card may show a small message icon, `New message`, `Waiting 6 days` or `Follow up Friday`. Full thread content never appears on the card. Clicking anywhere on the card opens detail. Dragging moves the local stage; the Move menu and keyboard controls provide the same action. Drag targets are announced and visibly highlighted. A local move offers Undo; provider send actions never promise undo.

List view is a semantic table alternative with columns: role, company, stage, recruiter, last message, next action and updated date. It supports keyboard navigation and the same filters.

### 7.3 Application detail

Header: role, company, stage pill, source link and Open in Gmail when a thread exists.

Properties section: recruiter, location/work mode, date applied, salary text, job URL, resume label and next action.

Conversation section: chronological plain-text messages grouped by the connected provider, with sender, timestamp, subject and source link. Never render untrusted email HTML or remote images.

Activity section: application created, stage moves, linked messages, follow-up changes, draft creation and send result.

Actions: Edit, Move, Archive, Restore, Set follow-up, Complete/close, Draft reply, Open original. An application can be useful without a linked message.

### 7.4 Inbox

Inbox is an iMessage-style conversation list/detail layout for real email. The list shows company, role, participant, latest subject/preview, message time and one action state. It must never resemble an independent chat network or a second email account.

The list is intentionally not a list of every application or every contact. It prioritizes unread, new, needs-reply and active conversations; search, filters and pagination reach older messages. One company may have zero, one or many contacts and threads.

The selected thread shows:

- Sender, recipient, subject, timestamp and direction for each message.
- Safe paragraphs, lists, links and line breaks from the original email.
- Collapsed quoted history and signatures with an explicit expand control.
- Attachment names and supported open/download actions.
- A clear link to the related application and company.

Provider HTML is sanitized. Scripts, tracking pixels and remote images are blocked by default. The interface may look like a conversation, but the underlying message remains a Gmail or Outlook email.

The detail view contains the real provider conversation, linked application summary and actions: Create application, Link application, Unlink, Open application, Draft reply and Open in Gmail. Search and pagination are visible. Show last sync time and Check now.

Action states:

- Needs your reply
- Waiting on them
- New message

Inbox actions include Create application, Link application, Open application, Draft reply, Open in Gmail/Outlook and Mark reviewed.

- No current action

These are filters and labels, not board columns.

### 7.5 Assistant

Assistant is a normal in-app chat panel with message bubbles kept visually quiet and close to the app's surfaces. It includes a prompt field with examples such as “Who needs a follow-up?” and “Show my applications waiting for a reply.”

The Assistant is one searchable conversation, not one conversation per company. It can appear as a right-side panel beside Inbox or Applications. Results are compact linked cards, for example: `Shopify — Interviewing — Thursday at 2 PM — Prepare for interview`.

Assistant messages must identify the applications and source messages used. Action responses use an inline review card with proposed change, source evidence and buttons: Review, Edit, Approve and Reject. Draft replies show recipient, subject and source before they can enter the composer. No assistant action sends, applies or changes a critical record without explicit approval.

### 7.6 Reply composer

The composer is a local draft editor, not a new inbox. Show From account, To recipient, subject, source thread and a rich-but-restrained body editor with safe formatting, links, attachments and signature. Show a Loop preview that resembles the final email. Provide **Open draft in Gmail** or **Open draft in Outlook** when supported so the user can inspect the provider-rendered compose screen. The final review step repeats the recipient, subject and complete body. Send is a distinct final button. During sending disable repeat clicks. Show sent, failed and uncertain delivery states; uncertain delivery offers Check sent mail and Open Gmail rather than claiming failure or success.

### 7.7 Add/edit application

Required: company and role. Optional: job URL, location/work mode, salary, recruiter, recruiter email, source, date saved, date applied, resume label, notes, stage and follow-up. The form can be opened from the board, Inbox or Assistant. Validation is inline and preserves entered data after errors. Save returns to the originating surface and focuses the new card or row.

### 7.8 Connections and Settings

Connections shows Gmail with account, capabilities, last sync, Check now, Reconnect and Disconnect. Separate read and send permission explanations. Future providers are not shown as usable V1 connections.

Settings includes AI consent/key if enabled, sync status, notification preferences, local data deletion/export, demo/live workspace state and About. Delete-local-data explains that Gmail messages are unchanged. Never show a fictitious connected or successful state.

### 7.9 Companies and Contacts

Companies is a searchable directory. Its rows show company logo or initials, number of applications, active stage summary, latest activity and next action. Opening a company shows all roles, contacts, conversations, notes and timeline events for that company.

Contacts is a searchable directory of recruiters, hiring managers and referrals. A contact is created only from a linked message or explicit user entry. Contacts can exist without an active conversation; the Inbox never creates placeholder rows for them.

### 7.10 Calendar

Calendar is a lightweight local view of interview and follow-up dates attached to applications. It is not a full provider calendar in V1. Selecting an event opens the related application and conversation. Empty, overdue and unsynced states are distinct.

## 8. Interaction and state requirements

- **Loading:** layout-matching skeletons; no fake progress percentages.
- **Empty:** one clear sentence and a next action.
- **Error:** plain explanation, preserved input, Retry/Reconnect and last successful sync when relevant.
- **Offline:** cached applications remain usable; provider and assistant actions are labelled unavailable.
- **Sync:** show syncing, synced time, paused, authorization expired and rate-limited states.
- **Save:** local edits show Saved or failed; network sends show accurate in-progress/result state.
- **Undo:** only local stage/archive/edit actions support Undo; sent email does not.
- **Drag:** pointer, keyboard and Move menu alternatives; never rely on drag alone.
- **Motion:** 120–180 ms for small transitions, no bounce, respect reduced motion.
- **Search:** preserve query and filters when navigating between board/list/detail where possible.
- **Long content:** truncate visually with accessible full text; never clip role, company or recipient without a detail path.

## 9. Accessibility

Target WCAG 2.2 AA for the desktop UI. Use semantic headings, labeled controls, visible focus, correct tab order, accessible names for icon buttons, live announcements for sync/draft/send results and focus restoration for dialogs. Board movement has a keyboard Move action. List view is a semantic table alternative. Test at 200% zoom, larger system text, VoiceOver and reduced motion. Do not rely on color, hover or tooltips as the only way to understand state.

## 10. Implementation boundaries

React + strict TypeScript, semantic CSS tokens and Lucide controls remain the chosen UI stack. Renderer code accesses data only through the typed preload API. It does not import Electron, Node, provider SDKs or database code. SQLite remains authoritative for local application state. Gmail-specific data stays in the Gmail adapter. Demo fixtures remain isolated from live data.

Every clickable control must work, be disabled with a reason, or be absent. Do not ship fake provider cards, fake assistant success, placeholder recruiter messages or decorative statistics.

## 11. V1 visual acceptance checklist

1. The Applications board is the first-class screen and uses exactly five columns in the required order.
2. Cards show role, company, recruiter when known, date context, stage and a concise message/action state.
3. Inbox groups real or clearly labelled demo messages by application and links back to the board.
4. Inbox presents email in a readable conversation layout while preserving sender, recipient, subject, timestamps, safe formatting and attachments.
5. Assistant is visibly an in-app helper, not a phone/SMS service or a replacement email account, and does not create one chat per company.
6. Detail view contains application facts, messages, activity and supported actions without overwhelming the board.
7. Add/edit, move, archive, restore, search, filter, detail, link/unlink and draft flows have default, loading, empty and error states.
8. Unimplemented integrations and extra product concepts are not shown as working V1 features.
9. No Chrome extension, SMS identity, auto-apply or automatic sending is implied anywhere in the UI.
10. Board, Inbox, Companies and Contacts remain usable with hundreds or thousands of records through search, filters, counts and progressive loading.
11. Screens remain usable at 1440×900, 1024×768 and 800×600; board scrolling and List view are intentional at narrow widths.
12. Actual screenshots, lint, typecheck, format, tests and production build results are recorded in `docs/validation.md` after implementation.
