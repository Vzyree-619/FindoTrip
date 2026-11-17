# Phase 15 Clean Checkout

The last tracked legacy snapshot before the replacement frontend foundation is `818d3788f3baeeb5ccb8e23c792178a7897411d3`. The next commit, `52a7dda`, added the new frontend and shared client. The legacy files remain tracked alongside the replacement. Use [[13 - Feature Traceability]] and [[14 - Phase 1 Source Report]] to review retained behavior and evidence before cleanup.

## Reproduction

Keep the Git checkouts separate. For local work use the Rust README to start PostgreSQL, run the explicit database migration, and start the API and worker. Run the replacement web app from `frontend/`, with `packages/api-client/` beside it under the frontend repository root. Node 24 and the Rust repository's pinned toolchain were used.

From the Rust checkout:

```sh
cargo build --locked --bins
python3 scripts/rehearse-db-restore.py
target/debug/export-openapi | cmp - contracts/openapi.json
```

Set `TEST_DATABASE_ADMIN_URL` to a disposable-test-capable PostgreSQL maintenance connection and put the matching PostgreSQL tools on PATH, or set `PG_BIN` and `PSQL_BIN` as appropriate. Set `BACKEND_ROOT` to the absolute path of the compiled checkout for the web acceptance run.

Run the Rust suites with the same database maintenance connection:

```sh
cargo fmt --check
cargo test --locked
STRIPE_SECRET_KEY=sk_test_findotrip_fixture \
STRIPE_WEBHOOK_SECRET=whsec_findotrip_fixture \
cargo test --locked -- --ignored
```

The synthetic Stripe settings match backend CI. Without them, the local finance test receives a provider-unavailable response. The configured run passed all 47 Rust tests, including 27 PostgreSQL tests. The fixture values establish local evidence handling only.

From the frontend checkout's `frontend/` directory:

```sh
npm ci
npm run api:check
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run test:proxy
npm run test:identity
```

Both were built from fresh shallow local Git clones. The run used warmed package caches with `npm ci --offline` and `cargo build --offline --locked --bins`. It used PostgreSQL 18.6 already running locally, with new databases and temporary media per journey. The generated Rust OpenAPI, checked-in Rust contract and frontend snapshot were byte-identical. No root legacy install, MongoDB instance, or copied `.env` was needed. All 24 frontend tests and journeys passed, including real Rust API journeys with both development and production web servers.

This establishes a local baseline before legacy retirement. Repeat the procedure after cleanup. Hosted staging, real sandbox payments, and native device testing are still separate acceptance gates.
