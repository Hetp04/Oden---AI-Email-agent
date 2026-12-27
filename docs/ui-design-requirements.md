# Loop — UI and design requirements

Version 1.1 · Working name · Companion to docs/requirements.md

## 1. Product and visual direction

Loop is a Mac desktop workspace for tracking requests and commitments in selected Gmail threads. It helps users see what needs their attention, what they are waiting for, and when to follow up. The interface must feel calm, precise and practical during a full workday. Take broad inspiration from the simplicity, neutral surfaces and clear hierarchy associated with Notion and ChatGPT, while creating Loop's own original interface. Do not reproduce their proprietary layouts, exact components or branding.

The interface should feel like a well-made desktop utility: quiet chrome, useful density, readable typography, intuitive controls, responsive transitions and clear information. Avoid generic AI dashboard aesthetics: no purple gradients, decorative sparkles, oversized headings, unnecessary statistics, marketing copy, large empty cards, stock illustrations or elaborate shadows. AI is a capability, not the visual identity.

Prototype scope: one user, one Gmail account, chosen threads, on-device data and a remote AI provider with consent. Outlook, Slack, Teams, iMessage, multi-account and agents are future capabilities. Do not show them as functioning, connected or available to connect in the prototype. Follow docs/requirements.md for functionality, security, scheduling and phase boundaries when this document is less specific.

## 2. Brand and tone

Working name: Loop. Use a simple wordmark, set in the same system font with semibold weight. The app icon should be a distinctive, simple loop symbol designed for small sizes; avoid adopting another product's logo. Do not hard-code the name in business logic. Use recognizable official Gmail artwork where available and permitted; use Lucide icons consistently for interface actions. Provider icon assets must come from an official source and follow applicable brand guidelines; do not approximate other services with emoji.

Voice: direct, calm, human and concise. Use verbs that describe the user's action. Examples: “Track thread”, “Review suggestion”, “Save draft”, “Send reply”, “Reconnect Gmail”. Avoid “AI-powered magic”, jokes about bugs, vague “all caught up” claims when sync is failing, and exclamation marks as a substitute for meaningful feedback. Never claim data is entirely local when email content is sent to an AI provider.

## 3. Color system

Light mode is the prototype default. Colors are design tokens, not literal values repeated in components. Primary means Loop's ink/primary action; secondary means subdued controls and information. A restrained blue is reserved for focus, links and selection, not a dominant brand wash.

| Semantic token         | Hex       | Use                                                  |
| ---------------------- | --------- | ---------------------------------------------------- |
| `canvas`               | `#F7F7F5` | Overall application background                       |
| `sidebar`              | `#F7F7F5` | Navigation surface                                   |
| `surface`              | `#FFFFFF` | Cards, inputs, panels, dialogs                       |
| `surface-muted`        | `#F6F6F4` | Board columns and grouped surfaces                   |
| `surface-hover`        | `#ECEDEB` | Neutral hover backgrounds                            |
| `surface-selected`     | `#E9EDF3` | Selected row/card, paired with border or indicator   |
| `border`               | `#DDDFDC` | Standard visible dividers and controls               |
| `border-subtle`        | `#E9EAE7` | Low emphasis separators                              |
| `text-primary`         | `#252525` | Primary content and headers                          |
| `text-secondary`       | `#575754` | Supporting content and metadata                      |
| `text-muted`           | `#6B6B66` | Tertiary labels, only where contrast permits         |
| `action-primary`       | `#262626` | Primary button fill with white label                 |
| `action-primary-hover` | `#39423C` | Primary button hover                                 |
| `accent`               | `#315F9B` | Links, active focus indicator, selected control text |
| `accent-soft`          | `#E7EEF8` | Subtle selection or informational background         |
| `success`              | `#246B42` | Completed/success text and icon                      |
| `success-soft`         | `#E9F4ED` | Success background                                   |
| `warning`              | `#805114` | Due soon, uncertain status text                      |
| `warning-soft`         | `#FCF2DF` | Warning background                                   |
| `danger`               | `#A5302D` | Destructive and error text                           |
| `danger-soft`          | `#FAECEA` | Error background                                     |
| `focus-ring`           | `#315F9B` | 2 px visible keyboard focus                          |

Use colors to support meaning alongside text and icons. All normal text must meet at least 4.5:1 contrast; large text and meaningful UI boundaries at least 3:1. Verify actual foreground/background combinations using automated contrast checks, including badges, disabled affordances and focus against adjacent surfaces. Do not rely on color as the only status indicator. Disabled text must remain legible; use an explanation when a disabled control cannot be acted on.

Optional dark mode is future scope. Use semantic tokens so a later theme can be introduced without changing components. Do not ship a nonfunctional theme toggle.

## 4. Typography, sizing and spacing

Font stack: `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Use the system UI font, not a network-loaded font. Use tabular numerals for timestamps and counts where useful. Avoid tightly tracked or decorative typography.

| Role                | Size / line height | Weight  |
| ------------------- | ------------------ | ------- |
| Page heading        | 24 / 30 px         | 600     |
| Section heading     | 16 / 22 px         | 600     |
| Card title          | 14 / 20 px         | 600     |
| Body and controls   | 14 / 20 px         | 400–500 |
| Supporting metadata | 12 / 17 px         | 400–500 |
| Small labels        | 12 / 16 px         | 500–600 |

Use a 4 px spacing base: 4, 8, 12, 16, 24, 32, 48. Page padding 32 px on roomy windows, 20–24 px when narrow. Sidebar 220–240 px; navigation row height 36 px. Header height 56–64 px with space for native traffic lights. Buttons and text fields: minimum 36 px height; target 40 px for primary controls. Icons: 16 px standard, 18 px navigation; 1.75–2 px stroke. Use 6 px radius on small controls, 8 px cards, 12 px dialogs. A subtle 1 px border is preferred to a shadow; floating dialogs may use a soft, restrained shadow. Support increased text size and avoid fixed heights that clip text.

## 5. App shell and navigation

Use a native-feeling Electron window with macOS traffic lights and a 64 px titlebar/drag region. Reserve the traffic-light area and mark all interactive regions as no-drag. Support resize, minimize, maximize, full screen and standard Cmd+W behavior. Initial size 1440 × 900; minimum 800 × 600. Restore previous size/position on reopen with off-screen recovery. At narrow sizes, collapse the sidebar to icons or a navigation drawer; prevent accidental clipping.

Sidebar, top to bottom: Loop wordmark; account label if connected; Today; Inbox; Board; Suggestions with real count; a divider; Automations; Connections; Settings. Current destination has a soft neutral selected background and a clear indicator. Show actual sync/connection state in the relevant screen, not a decorative live badge. The top content toolbar holds the current screen title, contextual search/filter, and a single primary action where appropriate. Keep persistent nav and keyboard focus stable across view changes.

## 6. Component specifications

### Buttons

Primary: dark ink fill, white label, 8 px radius; one primary action per local region. Secondary: white fill, neutral border, ink label. Tertiary: transparent, for lower-priority actions. Destructive: red text or red confirmation button only in destructive confirmation dialogs. States: default, hover, pressed, focus-visible, disabled and loading. Show progress on asynchronous operations and preserve button width. Never signal success before the action succeeds.

### Inputs and selectors

White surface, visible neutral border, label above or adjacent, 8 px radius, focus ring outside border. Provide placeholder only as an example, not a replacement for labels. Error message below the field plus error icon and accessible announcement. Password-style API key field is masked, includes show/hide and replace controls; never reveal a previously saved key. Text area preserves line breaks; predictable resize. Dates display in local time and expose timezone context where ambiguity matters.

### Cards

Board cards: compact white surface, subtle border, 12–16 px padding, 8 px vertical separation. Content hierarchy: title, short context, then person/source/due metadata. Use Gmail logo and sender/recipient name where meaningful. Show due and follow-up separately, never imply a follow-up check is an actual promised deadline. Hover reveals a subtle border and accessible overflow menu; keyboard focus shows ring. On selection, selected state stays visible independent of hover. Avoid shadows on all cards and avoid excessive badges. Card actions include Open details, Move, Snooze, Complete/Reopen and Delete; all have keyboard equivalents.

### Status labels

Use text-first compact pills: Needs my action, Waiting on them, Follow up, Done, Snoozed, Suggestion. No color-only distinctions. Success is muted green, attention amber, urgent overdue may use restrained red. A status pill is not an interactive control unless explicitly labeled and keyboard-operable.

### Dialogs, panels and toasts

Detail inspector appears on the right at 420–520 px on wide windows; use full-width overlay or dedicated view on narrower windows. Maintain clear close control, Escape support, focus management and scrollable content. Confirmation dialogs use a title, consequence, clear primary and Cancel. Do not offer a misleading undo for sent email or irreversible deletion. Toasts are short and contextual; provide Undo only for supported local actions. Persist errors requiring action in the relevant view, not just a transient toast.

### Menus, tooltips and tabs

Menus use consistent spacing and grouping, keyboard arrows and Escape, with destructive action separated. Tooltips explain icon-only actions but are not their sole accessible name. Tabs clearly distinguish selected, hover and focus states. Filter controls display active filters and a way to clear them.

## 7. Screen-by-screen requirements

### 7.1 Onboarding

A centered, compact setup window with a visible progress indicator: Welcome → Connect Gmail → Choose threads → AI analysis → Ready. Each step can be revisited; Do this later is available wherever feasible. Explain that selected thread content is sent to Anthropic only after consent, while Loop stores its own data locally. Clarify that Gmail permission technically grants access beyond selected threads, though Loop processes only selected ones. Provide “Try demo mode” and label demo mode when active. Sign-in opens the system browser; show waiting, cancel, success, declined, expired and retry states. Ready links to Inbox and Board. Do not ask for a Gmail password in Loop.

### 7.2 Today

Header “Today” and local date. Left/main region: Due today, Follow up, Upcoming, each with compact actionable rows; right column on wide windows: recent changes and drafts requiring review. Each row shows title, person, source, due/follow-up date and status, with Complete, Snooze and Open details. A summary count must derive from current data. At narrow widths stack sections. Empty state: “Nothing due today” and a quiet link to Board; if offline or sync failed, say so separately.

### 7.3 Inbox / thread picker

Header “Inbox”, search, refresh and sync timestamp; display list of recent Gmail threads (subject, participants, snippet if available, date, tracking state). Fetch bounded/paginated lists. Selecting a row opens a conversation preview with plain text, sender, date and Track thread / Stop tracking / Open in Gmail. Explain exactly what tracking does. Track is a user action: do not create cards from arbitrary unselected mail. Empty, loading, no search match, offline, reconnect and permission states are required. Never render email HTML, remote images or hidden tracking pixels.

### 7.4 Board and list

Four columns in order: Needs my action, Waiting on them, Follow up, Done. Column header contains text and live count; columns use a muted surface and show meaningful empty states. Provide search, clearable filters and Board/List view switch. Cards drag between columns and also expose Move to menu and keyboard-accessible controls. If a move changes owner or follow-up time, preview/confirm the actual change. Manual create/edit forms include title, person, owner, due date and optional thread; user can edit, snooze, complete, reopen, archive and undo. Show Snoozed through a filter, not as a fifth board column. On narrow windows use horizontal scrolling for columns with visible affordance; preserve a usable list option.

### 7.5 Suggestions

Show proposed cards and changes in a review queue. Each row shows action, target item if applicable, sender, date, exact source evidence and a brief reason. Provide side-by-side current/proposed values for status/date changes, and Approve, Edit and Reject. For completion, evidence must show the specific outcome; a generic reply is insufficient. Show stale suggestions distinctly with Refresh/Review; preserve manual edits. Confidence is optional secondary metadata, not a guarantee. Empty state “No suggestions to review”; loading/error states remain explicit. No automatic action initially.

### 7.6 Item detail

Header with title, status and more menu. Properties: owner, person, source, promised deadline, next follow-up, snoozed-until and creation date when relevant. Main area: reason/evidence linked to the original message, related conversation in chronological order as plain text, activity history and editable draft. In a thread with multiple tracked requests, show related items and their independent statuses. Actions: edit, move, snooze, mark done/reopen, archive, draft reply and open in Gmail. Clearly identify old data or unavailable evidence. Avoid asserting completion merely because a reply arrived.

### 7.7 Reply composer

Opening a draft presents From, To, subject, reply target, editable multiline body and source context. Use a separate, explicit “Review and send” then “Send reply” confirmation with recipient, subject and final text; any edit invalidates confirmation. Display clear progress, sent state, definite failure and uncertain-send state. Disable repeated clicks while sending. For uncertain delivery, show “Delivery could not be confirmed” with Check sent mail / Open Gmail; do not imply that retry is safe. Drafts are local and the assistant can generate a draft only after consent. No reply-all or attachments in this prototype.

### 7.8 Automations

Present only implemented settings: Gmail check interval, default follow-up delay, review suggestions and reminders. Clearly show “Checks while Loop is running”; changing a setting requires Save where appropriate. Initially all AI changes go to review. Do not show an autonomous rule builder, agent runs, or auto-send control as functional prototype features. Future concepts can be described in documentation without disabled marketing clutter in the app.

### 7.9 Connections

Gmail account row with brand icon, account address, connection status, granted capabilities, last successful check and actions Reconnect, Check now, Disconnect. Explain read access and sending authorization separately; request sending when first needed. Distinguish revoked, expired and offline states. Disconnect confirmation explains whether local data will remain and offers a separate clear-data action. Additional services remain outside prototype navigation and cannot be displayed as connected.

### 7.10 Settings and privacy

Sections: General (launch at login, menu bar preference when implemented), AI (provider, model, masked key and consent), Sync (interval/status), Notifications (permission, due/follow-up toggles), Data (local storage description, delete data) and About. State plainly that tracked message content is sent to Anthropic for enabled AI features, and show access/retention details only when verified. Test key without logging it; never show a fictitious success. Delete-all confirmation lists what is removed from this Mac and says Gmail messages remain unchanged; do not promise deletion from external systems. Password fields, permission errors and reconnect options must be usable with keyboard and screen readers.

### 7.11 Menu bar and notifications

When enabled and application is running, menu-bar popover shows Loop, a short list of due items with title and status, Open Loop and Quit. Opening a notification navigates to the correct item. Show actual reminder status; no scheduled or background claims after the app quits. Keep controls large enough to click and preserve focus.

## 8. Interaction and state requirements

- Loading: skeletons reflect the actual expected layout; use subtle animation with reduced-motion support. Avoid fake progress percentages.
- Empty: one clear line and a next action; never invent tasks or claim all work is complete when disconnected.
- Error: describe the issue, preserve user input, give Retry or Reconnect when appropriate, and identify the last successful sync.
- Offline: retain access to cached cards; label unavailable Gmail/AI actions; retry safely after connection returns.
- AI: label suggestions as suggestions and show evidence. Confirm before sending. A confidence percentage is not proof of correctness.
- Delete/undo: archive offers time-limited undo; deletion of all local data requires explicit confirmation. Sent mail cannot be undone by an app toast.
- Drag: pointer, keyboard and menu alternatives; indicate valid targets and announce resulting move. Do not rely on drag alone.
- Motion: 120–180 ms for small hover/panel transitions, no springy bounce; respect system reduced-motion settings. Never delay an action just to play an animation.
- Save state: show Saving, Saved or failed inline where needed; no misleading optimistic success for network sends. Resolve local write errors and roll back optimistic UI.

## 9. Accessibility and keyboard

Meet WCAG 2.2 AA as the target for desktop content. Use semantic HTML, properly associated labels, descriptive icon button names, visible focus, correct tab order, text alternatives and live announcements for sync/suggestion/send results. Dialogs trap focus and restore it to the trigger; Escape closes non-destructive overlays. Support VoiceOver and macOS accessibility preferences, including reduced motion and increased contrast; test at 200% zoom and larger text. Keyboard shortcuts should avoid collisions with system/browser commands, be documented in the app and be remappable if a global shortcut is implemented. Use native date input semantics and expose time zone.

## 10. Implementation requirements

React + TypeScript strict, Tailwind tokens and Lucide React are the chosen stack. Define semantic colors, sizes and radii once with CSS variables and map Tailwind to them. Organize reusable primitives separately from feature-specific components; avoid huge generic component frameworks. Use Zustand for transient UI state; local database remains source of truth. Access data through typed preload API only. Do not place secrets, network calls, raw HTML or database code in renderer. Keep screenshots/fixtures separate from production data; never fake account connections. Optimize long lists by measuring before introducing virtualization. Respect CSP; bundle assets locally.

Implement only the screens and behaviour authorized for the current phase in docs/requirements.md. During Phase 1, all data and actions are demo-only and honestly labeled; live integrations are implemented in later phases. Every visible clickable action must do what it says or be clearly disabled with a reason. Use real loading and error states. Keep the interface modular and performant, with simple components, meaningful names, no duplicated logic or decorative code.

## 11. Design acceptance checklist

1. All typography, spacing, surfaces, colors and icons consistently use the tokens above.
2. Every prototype screen and action in scope has a designed default, loading, empty and error state; narrower windows remain usable.
3. Board and list show correct state, source, owner and due/follow-up distinction; drag has a keyboard alternative.
4. Gmail thread selection, AI consent and suggestions accurately reflect actual capabilities and prevent unrelated email processing.
5. Composer clearly displays the real recipient and subject, requires user confirmation and handles uncertain sends without misleading success.
6. Keyboard focus, VoiceOver labels, contrast and reduced motion have been verified in the actual app.
7. Demo mode is clearly labeled; unavailable future integrations are not presented as real connections.
8. No unreadable gray text, decorative AI imagery, stock dashboards, irrelevant metrics or false privacy guarantees.
9. Review real screenshots at 1440 × 900, 1024 × 768 and 800 × 600, including long names, long subjects, empty datasets, offline and dark text contrast. Record actual results; mockups are not proof of implementation.

## 12. Prompt for the coding agent

> Read docs/requirements.md and docs/ui-design-requirements.md before implementing the named phase. Build Loop's original, calm, modern macOS interface using the semantic tokens, typography, component and screen specifications in this document. Take high-level inspiration from Notion and ChatGPT's simplicity, while creating distinct layouts and components. Use real, properly sourced service icons and Lucide controls. Keep the UI functional, accessible, efficient and limited to the actual prototype capabilities. Do not add fake live integrations, gradients, unnecessary dashboards, decorative AI symbols or generic filler. Start with a short plan and list the files to change; wait for approval if requested. Implement only the requested phase, test the real interactions, check responsive window sizes and keyboard access, and report verified results and limitations.

## 13. December 2026 interface redesign

Research references:

- [Notion navigation](https://www.notion.com/help/navigate-with-the-sidebar): persistent workspace navigation and search as a primary entry point.
- [Notion database views](https://www.notion.com/help/views-filters-and-sorts): explicit view switching and nearby filtering controls.
- [Apple sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars): collapsible navigation and list/detail separation.
- [OpenAI design guidelines](https://openai.com/brand/): restrained typography and an original product identity; no copied OpenAI marks or proprietary fonts.

Applied to Loop: a compact titlebar, grouped neutral navigation, a collapsible sidebar,
workspace search (⌘K / Ctrl+K), persistent demo identification, and contextual create
actions. Today uses actionable rows with a drafts/activity rail. Board has named view
tabs, clearable filters and a real table alternative. Cards separate source context,
person, promised deadline and follow-up. Inbox uses a conversation list/detail layout.
Settings, connection setup, reviews, onboarding and dialogs share the same surfaces,
controls and spacing. Provider artwork is the existing official Gmail asset; avatars
use initials instead of synthetic photographs.

The implementation changes renderer presentation and local interactions; the typed
preload boundary, SQLite authority and separate demo/live databases are preserved.
No packages were added. Gmail sending, AI extraction/update integration, native
reminders and release acceptance remain separate implementation work. They are not
represented as connected or successful by the redesigned UI.
