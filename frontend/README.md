# FindoTrip web frontend

A separate **React Router 7 framework-mode** application with React 18, TypeScript, Tailwind, server rendering, loaders and forms. This is the user-approved maintained upgrade path from the original Remix 2 frontend. The legacy `app/` remains a reference, with no new app imports or database access here. [Official Remix upgrade guide](https://reactrouter.com/7.18.5/upgrading/remix).

## Setup and commands

Use Node 24. Run commands from this directory, not the legacy project root:

```sh
npm ci
npm run api:check
npm run typecheck
npm run lint
npm test
npm run build
npm run test:proxy
npm run dev
```

The frontend package lock pins resolved dependencies. The sibling `../packages/api-client` directory must be present: it contains shared transport source and generated DTOs for web and a future React Native client. This is deliberately not a dependency on the Rust source tree at runtime.

## Local services

- Web development: `http://127.0.0.1:5174`
- Production preview: `http://127.0.0.1:3001`
- Rust API: `http://127.0.0.1:4000`
- Local PostgreSQL: `127.0.0.1:5433` (owned by the backend's dev cluster/Compose)

Start the backend and database using the backend README. The frontend still renders a useful status page when either is unavailable; it never fabricates backend or schema readiness.

`API_INTERNAL_ORIGIN` is deployment-controlled and must be an HTTP(S) origin without credentials/path/query/fragment. Default: `http://127.0.0.1:4000`. Vite reads `.env` and aligns its SSR process with its proxy target. Production environment must be set explicitly:

```sh
API_INTERNAL_ORIGIN=http://127.0.0.1:4000 PORT=3001 npm start
```

Both servers bind loopback by default. Browser `/api/v1` requests are proxied to Rust in development and production. SSR forwards Cookie only to the fixed configured API origin and rejects redirects. No database/gateway/storage secret is used in this app. TLS/deployment and actual identity features remain later phases.

## Shared API client and contract workflow

`app/lib/api-client.ts` reexports `../packages/api-client/src/index.ts`. That package uses standard fetch/URL/AbortController/timers and generated TypeScript types, with no React/Remix/Node-specific runtime imports. It supports web SSR cookies OR a native access-token getter, rejects mixing them, and keeps no credential storage. Backend login/refresh and authorization are Phase 3 work.

Rust DTOs/routes → backend OpenAPI export → frontend snapshot → both generated type copies:

```sh
npm run api:import
npm run api:generate
npm run api:check
```

Export the authoritative backend contract first. `BACKEND_OPENAPI_PATH` overrides the default sibling source path for independent checkouts. The snapshot is checked in so frontend CI does not need a live backend. Generation writes frontend and shared-package types together; drift checks compare both. Do not manually change generated type files.

## Checks and practical limits

- `npm test`: real loopback HTTP transport/config tests, including safe errors, malformed responses, redirects, deadlines and native bearer/cookie separation.
- `npm run test:proxy`: starts temporary development/production frontend processes against a **test-only** upstream to verify credential forwarding, unbuffered stream chunks and outage behavior. Requires `npm run build` first. These tests do not claim real backend/database readiness.
- `npm run typecheck`: framework route generation and TypeScript checks, including shared client source.
- `npm run lint`: frontend and shared client ESLint checks.
- `npm run format:check`: formatting of authored source; generated types/snapshots are checked by generation instead.

Phase 2 adds actual Rust/PostgreSQL runtime checks separately and records results in the Obsidian phase ledger/report. Native package structure is prepared, but no iOS/Android app is built here. See the shared package README and `15 - Web and React Native Architecture.md` for native credential storage, PKCE, device networking and actual mobile acceptance requirements.

Root legacy TypeScript/ESLint inputs exclude `frontend` and `packages`; this app has independent package/config/build inputs. Frontend CI runs from this directory, with the shared package checked out alongside it.
