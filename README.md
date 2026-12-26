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

Phases 0–2 supply the secure desktop foundation and an interactive demo workspace.
Try demo mode, then create/edit/move/snooze/complete/archive cards, review suggestions,
write drafts and undo local actions. Demo data persists in a separate encrypted SQLite workspace under Electron userData.
Gmail, AI and sending enter in later phases. Packaging/signing and native SQLite verification are
later milestones; a production bundle is not a signed distributable.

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

Provider SDKs will be added when their phases need them. This keeps the foundation small and avoids
creating empty architecture layers.
