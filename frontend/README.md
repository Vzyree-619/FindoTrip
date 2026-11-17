# FindoTrip web frontend

A separate **React Router 7 framework-mode** application with React 18, TypeScript, Tailwind, server rendering, loaders and forms. This is the user-approved maintained upgrade path from the original Remix 2 frontend. The legacy `app/` remains a reference, with no new app imports or database access here. [Official Remix upgrade guide](https://reactrouter.com/7.18.5/upgrading/remix).

The [deployment rehearsal](../deploy/README.md) covers the production image, private upstream routing, and local HTTPS.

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

Start the backend and database using the backend README. The `/status` route still renders a useful status page when either is unavailable; it never fabricates backend or schema readiness.

`API_INTERNAL_ORIGIN` is deployment-controlled and must be an HTTP(S) origin without credentials/path/query/fragment. Default: `http://127.0.0.1:4000`. Vite reads `.env` and aligns its SSR process with its proxy target. Production environment must be set explicitly:

```sh
API_INTERNAL_ORIGIN=http://127.0.0.1:4000 WEB_PUBLIC_ORIGIN=http://127.0.0.1:3001 PORT=3001 npm start
```

Both servers bind loopback by default. Browser `/api/v1` requests are proxied to Rust in development and production. SSR forwards Cookie only to the fixed configured API origin and rejects redirects. No database/gateway/storage secret is used in this app. Account/identity and enrollment features are implemented in Phase 3. TLS/production deployment remains a later phase. Set backend `APP_PUBLIC_ORIGIN` and frontend `WEB_PUBLIC_ORIGIN` to the same exact browser origin, including port. A preview on port 3001 requires changing/restarting the backend origin too; multiple simultaneous browser origins are deliberately not enabled.

## Shared API client and contract workflow

`app/lib/api-client.ts` reexports `../packages/api-client/src/index.ts`. That package uses standard fetch/URL/AbortController/timers and generated TypeScript types, with no React/Remix/Node-specific runtime imports. It supports web SSR cookies OR a native access-token getter, rejects mixing them, and keeps no credential storage. Backend browser/native login, rotating refresh and authorization are implemented. SSR web actions use a dedicated fixed-origin transport that preserves individual Set-Cookie headers and forwards the session-bound CSRF token.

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

## Phase 3 account and provider pages

`/login`, `/register`, `/reset`, `/account`, `/providers` and `/admin` are web routes backed by the same Rust identity domain used by native clients. They cover profile/preferences, verification/reset, password change/deactivation, active devices, provider drafts/submission and admin review. Role navigation uses the backend principal; hiding navigation never replaces backend authorization. Account loaders/actions are no-store, form bodies are bounded at 16 KiB, and submitted fields are allowlisted.

Development email is captured in PostgreSQL and inspectable only through the backend CLI (`identity-admin mailbox <email>`); no HTTP endpoint exposes mail tokens. Register and verify an account, then use `identity-admin grant-admin <email>` to bootstrap an administrator. There are no default credentials. Password reset/change revokes all sessions. Production identity startup refuses the captured-mail adapter pending real delivery configuration.

Full cross-repository acceptance (requires this frontend's production build, the sibling backend's debug bins, and PostgreSQL):

```sh
TEST_DATABASE_ADMIN_URL=postgres://findotrip:findotrip_local@127.0.0.1:5433/postgres \
PSQL_BIN=/opt/homebrew/opt/postgresql@18/bin/psql npm run test:identity
```

`BACKEND_ROOT` overrides the sibling source directory. On other hosts use `PSQL_BIN=psql` or its installed path. These two acceptance tests create/drop uniquely named disposable databases and spawn actual Rust and development/production frontend servers on temporary loopback ports. They inspect real captured messages, login/SSR cookie handling, profile/CSRF, provider submission/admin forms, direct native rotation, logout/reset and replay. Backend runs with `APP_ENV=test`; this is not a claim of production backend/mail readiness. Standalone frontend CI cannot run the cross-repository check until a backend remote checkout is configured; it runs the unit/proxy checks and contract/build gates. Backend CI runs the real PostgreSQL identity integration tests independently.

Phase 3 suite at that handoff: 11 frontend/shared unit tests, two proxy tests and two real-backend acceptance journeys. Phase 4 updates the current total below. Eight isolated backend identity tests cover negative/concurrent cases separately. No iOS/Android app has been built; future device acceptance is still required.

## Phase 4 catalog and management

The public home now shows actual published catalog entries; `/catalog`, `/listings/:id` and `/hosts/:id` provide discovery, gallery/typed details and safe provider profiles. `/manage`, `/manage/new/:kind`, `/manage/:id` and `/listing-review` provide provider creation/edit/transitions, media upload/selection and admin review. The connection check moved to `/status`.

The shared Rust API owns provider permissions, stable room IDs, validation, revision-specific approval and publication. Editing a live listing takes it back to an unpublished draft. Forms are typed for properties/rooms, vehicles/private credentials and tours. Web forms convert PKR decimal amounts using BigInt; the API stores decimal-string minor units. Date availability, quoted totals and booking are Phase 5 onward, so the UI does not invent them or review ratings.

Upload controls send init metadata, raw bytes and completion through the same-origin API proxy with the session's CSRF token. JPEG/PNG normalization and private PDF visibility belong to Rust. The shared native client accepts Uint8Array rather than a DOM File. The local object store and configurable S3 adapter are documented in backend `docs/catalog-contract.md`; the web app has no bucket credentials.

Optional review data: run the backend's explicit `catalog-fixtures` command after migration. The three examples are clearly synthetic and do not create a default administrator or known password. Use real registration/provider approval for your own editable listings.

Current suite: **13** shared/frontend unit tests, **two** proxy tests and **two** actual Rust/PostgreSQL identity-plus-catalog journeys. `npm run test:identity` retains its existing name and now covers native image upload, web tour create/review/publish/unpublish and public media/profile access in both frontend modes. It isolates temporary media roots as well as databases. Six backend catalog/media tests cover all three service kinds, negative permissions, pagination, fixtures and byte validation; the local S3 signing/GET/PUT check is separate. Cloud IAM/bucket, actual mobile-device and production mail/deployment acceptance remain future gates.

## Phase 5 inventory and pricing

Provider/admin inventory forms: `/inventory/:id`; public calendars/range pricing: `/availability/:id`; owned expiring quotes: `/quotes/:quoteId`; date-aware discovery: `/date-search`. Rust is authoritative. Generated schema copies support native bearer transport. Current frontend checks total 19: 15 unit, two proxy and two real-server journeys. Read the vault Phase 5 report for search bounds, rounding, eligibility and future booking/mobile limits.

## Phase 6 bookings

An owned quote links to checkout. Customer history and notifications appear at `/bookings`. Provider booking operations and date-range filtering are at `/bookings?provider=true`. Start the Rust worker alongside the API for hold expiry and in-app notification delivery. Payment is arranged offline in this phase.

## Phase 7 finance

The booking's payment page shows receipt and refund status and can open Stripe test Checkout when the backend sandbox is configured. Offline references are available from the same page. Provider and administrator finance screens are at `/finance`. Start the Rust worker to apply verified provider evidence and reconcile payments and refunds.

## Phase 8 customer workspace

Use `/workspace` for favorites, reviews, preferences and privacy requests. Listing reviews and save controls are at `/listings/:id/reviews`. Confirmed or completed bookings link to a printable voucher. Start the Rust worker for review invitations.
