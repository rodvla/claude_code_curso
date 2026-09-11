# Snap

URL shortener with analytics.

## Stack

- Node.js + Express + TypeScript (strict mode, ESM)
- SQLite via `better-sqlite3` (no ORM)
- Vitest for tests

## Scripts

| Script           | Description                          |
|------------------|--------------------------------------|
| `npm run dev`    | Start the server with hot reload     |
| `npm run build`  | Compile TypeScript to `dist/`        |
| `npm start`      | Run the compiled server              |
| `npm test`       | Run the test suite once              |
| `npm run test:watch` | Run tests in watch mode         |
| `npm run typecheck`  | Type-check without emitting       |

## Layout

```
src/
├── app.ts              # Express app factory
├── server.ts           # HTTP entrypoint
├── db/                 # better-sqlite3 connection & migrations
└── modules/
    ├── urls/           # URL shortening domain
    ├── auth/           # Authentication
    └── dashboard/      # Owner dashboard
```
