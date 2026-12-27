# Loop Jobs

A macOS desktop job application tracker with a Kanban board, connected recruiter-message inbox and in-app assistant, built with Electron, React and TypeScript.
The authoritative specification is [docs/requirements.md](docs/requirements.md).

## Development

Use Node **24.15.0** (see `.node-version`) and npm.

```sh
npm ci
npm run dev
```

`npm ci` installs the pinned Electron binary through `install-electron`. The initial
download requires network access. Closing the last window quits the application;
the menu bar/background option belongs to Phase 7.

| Command                | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Native desktop window with Vite hot reload                |
| `npm run build`        | Type checks and production bundles in `out/`              |
| `npm start`            | Run the production build without a development server     |
| `npm run lint`         | ESLint, including renderer import boundaries              |
| `npm run typecheck`    | Strict checks for main/preload and renderer               |
| `npm test`             | Deterministic unit tests                                  |
| `npm run test:e2e`     | Build and launch Electron for native smoke/security tests |
| `npm run format:check` | Prettier validation                                       |

## Current scope

The product specification now describes **Loop Jobs V1**: a five-column application board
(`Saved`, `Applied`, `Interviewing`, `Offer`, `Closed`), an Inbox that groups recruiter
messages by application, application detail views and an in-app assistant. The product
does not use a Chrome extension, iMessage, a new phone number or automatic job
applications. See [docs/requirements.md](docs/requirements.md) and
[docs/ui-design-requirements.md](docs/ui-design-requirements.md) for the complete target.

The target UI combines the five-column board with an iMessage-style Inbox for real
Gmail/Outlook email, searchable Companies and Contacts directories, local Calendar
dates and an Ask Loop assistant. The Inbox is a presentation layer over provider
email: replies use real email recipients, subjects and formatting, and sending always
requires explicit approval. Search, filters and progressive loading support hundreds
or thousands of applications without rendering them all at once.

The desktop app opens the Applications board after onboarding. Try the demo to
explore fictional jobs and messages, or use a local workspace for your own records.
Switch from the demo to your workspace in Settings. The two workspaces use separate
encrypted SQLite databases. Board and List support search, filtering, editing,
stage changes, undo, archive and restore. Draft replies can be saved and previewed
locally. Sending email from Loop is still unavailable.

Unsigned development packages build for Intel and Apple silicon; only Intel runtime
loading has been verified on this development machine.

## Boundaries

`src/main` owns native capabilities and serves bundled renderer files from the
restricted `loop://app` protocol. `src/preload` exposes a narrow, validated workspace API. Main-process handlers
validate sender/frame and DTOs; SQLite is authoritative. `src/shared` contains only
platform-independent types. `src/renderer` owns the React interface and has no
Node or Electron imports.

The window uses context isolation, sandboxing, disabled Node integration and web
security. Navigation, new windows, permissions and downloads are denied. Production
CSP blocks external network requests and inline scripts. Development permits
Vite's inline refresh preamble/styles and loopback websocket; production does not.
See [Electron security guidance](https://www.electronjs.org/docs/latest/tutorial/security).

The Gmail provider owns all Google SDK calls. AI and sending providers will be added
when their phases need them.
