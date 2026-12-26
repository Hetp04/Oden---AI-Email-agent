# Loop

A macOS desktop action inbox, built with Electron, React and TypeScript.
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

Phases 0–2 supply the secure desktop foundation, interactive interface and persistent
local workspaces. The Phase 3 implementation adds Google Desktop OAuth, selected-thread
Gmail reading, paginated search, incremental history sync, reconnect and retry handling.
See [Gmail setup](docs/gmail-setup.md) for the local configuration and test-account walkthrough.
The real-account acceptance test remains pending; no real mailbox has been accessed.

Try demo mode to create/edit/move/snooze/complete/archive cards, review synthetic
suggestions, write local drafts and undo local actions. Demo and live data are
stored separately in encrypted SQLite workspaces under Electron userData.
AI extraction, live status suggestions, sending, notifications and menu bar support
remain later phases. There are no production AI calls or mail sends in this build.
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
