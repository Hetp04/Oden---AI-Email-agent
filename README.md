# Loop Jobs

A browser based job search board built with Next.js, React and TypeScript.

## Development

Use Node 24.15 or later in the Node 24 release line.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. The first version ships only the Applications screen with five stages, board and list views, search, filters, move controls and sample data. Added jobs and stage moves are saved to browser storage on the current device.

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

## Current limits

There are no accounts, server database, cross-device sync, Gmail connection or email automation yet. Do not store sensitive application details in this prototype's browser storage. The demo records are examples.
