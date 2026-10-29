---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, phase-report, verification, mobile]
---

# Phase 2 Verification Report

## Outcome

**Phase 2 complete.** The standalone Rust backend and separate web frontend are installed, locked, generated, built and verified together with real PostgreSQL. Work stops before Phase 3 identity/provider enrollment.

The user added React Native compatibility as an architectural requirement and explicitly approved React Router framework mode after the latest Remix 2 dependency tree showed unpatched advisories. The new web app uses React Router 7.18.5; the legacy app remains an unchanged Remix feature reference. The shared TypeScript transport has no framework-specific runtime imports.

## Installed and resolved baseline

| Component | Verified version |
|---|---|
| Rust / Cargo | 1.99.1, pinned in backend toolchain file |
| Axum | 0.8.9 |
| Tokio | 1.54.1 |
| SQLx | 0.8.6 |
| Utoipa | 5.5.0 |
| PostgreSQL | 18.6, native localhost cluster |
| Node / npm | 24.18.0 / 11.16.0 |
| React Router framework | 7.18.5 |
| React | 18.3.1 |
| Vite | 6.4.5 |
| TypeScript | 5.8.3 |
| ESLint | 10.13.0 |
| openapi-typescript | 7.13.0 |

`Cargo.lock`, `frontend/package-lock.json`, backend `rust-toolchain.toml` and frontend `.nvmrc` preserve the baseline. GitHub Actions definitions are present; remote Actions were not executed. Local CI-equivalent checks passed.

## Changes delivered

- Real Rust API/worker/DB/contract-export binaries with validated configuration, safe structured errors, server request IDs and bounded readiness.
- SQLx pool connections use UTC. Real migrations and deterministic development fixtures were applied twice successfully; production seeding is rejected.
- Worker SIGTERM registration occurs before startup is announced; a pinned shutdown future avoids timer-selection races. A real process-level regression test covers unavailable DB shutdown.
- Actual Rust-generated OpenAPI replaced the Phase 1 draft. Web/shared TypeScript schemas are generated from that document, and generation drift checks pass.
- `packages/api-client` is shared, framework-neutral transport with explicit cookie OR bearer credentials, current-token retrieval, portable abort handling, strict origin validation, safe errors and redirect protection.
- React Router web build, SSR loaders, same-origin development/production proxies and actual browser refresh work against the Rust API.
- Native security/refresh/PKCE/storage/versioning/upload/realtime decisions are documented in [[15 - Web and React Native Architecture]] and added to Phase 3 acceptance.
- Backend and frontend runbooks, CI gates, source manifests and this vault were updated. Root legacy TypeScript/ESLint excludes the independent frontend/shared package; legacy application source and its package manifests/lockfile remain unchanged.

## Checks actually passed

### Backend — 10 tests

- `cargo check --all-targets`.
- `cargo fmt --check`.
- `cargo clippy --locked --all-targets --all-features -- -D warnings`.
- `cargo test --locked`: 2 configuration + 5 HTTP + 1 Unix process-lifecycle test pass. The 2 DB tests are explicitly marked opt-in in this command.
- `TEST_DATABASE_ADMIN_URL=... cargo test --locked --test database -- --ignored`: both real disposable-database tests pass and clean up their generated databases.
- `cargo build --locked --release --bins`: all optimized binary builds pass.
- `db migrate` twice, `db seed` twice, `db check`: pass on the actual project database.
- Compiled OpenAPI export matches the recorded document byte-for-byte.
- Invalid production configuration rejects startup with a safe message.
- API and worker SIGTERM exit cleanly; worker termination is tested after observed startup, not a fixed delay alone.

### Frontend/shared client — 11 tests

- Fresh locked `npm ci --offline --no-audit --no-fund` succeeds using the newly populated local cache.
- `api:import`, `api:generate`, `api:check`: actual schema/types generation and round-trip checks pass for both copies.
- `typecheck`, `lint` (including shared transport), `format:check`, production build: pass.
- `npm test`: 9 loopback HTTP/config tests pass, including native bearer updates, omitted cookies, credential-family ambiguity rejection, safe errors, malformed payloads, redirect protection and deadlines.
- `test:proxy`: 2 real temporary development/production server tests pass for forwarding, stream chunks and upstream outage behavior. Their upstream is explicitly test-only, not evidence of real DB readiness.
- Final `npm audit --json`: zero reported vulnerabilities in the **new frontend** dependency tree. This is not an audit of the retained legacy project or a claim of permanent security.
- Built browser assets contain none of the checked database/internal API configuration strings.

### Real integrated runtime

- Direct Rust API, development proxy and production proxy return readiness 200 with real DB/schema up and matching response-header/body request IDs.
- Both web server modes render API reachable and schema ready through real SSR calls.
- Stopping the API leaves a usable web page with an honest Unavailable state.
- Stopping only the project database preserves API liveness 200, returns readiness 503 through all three paths, and leaves both SSR pages showing the degraded DB state. Restarting PostgreSQL restores readiness 200.
- The shared native-style client calls the actual API directly with no Cookie or Remix context. These are public foundation endpoints, not authenticated mobile-user operations.
- Browser reload and the Check connection control show real updated readiness. Screenshot: ![[Evidence/phase-2-foundation.jpg]].

Machine-readable results: `Inventories/phase-2-checks.json`; source baseline: `Inventories/phase-2-source-manifest.json`.

## Environment issues resolved

Homebrew's Rust package would pull a large LLVM dependency, so Rust was installed from the official minimal distribution. Parallel byte-range downloads were bounded and checked against official SHA-256 values. Temporary component chunk copies (94,702,680 bytes) were removed after installation; the interrupted stable alias was removed after the pinned 1.99.1 toolchain succeeded.

Homebrew PostgreSQL post-install/service generation failed on this pre-release macOS. Packages were installed without the incompatible steps, and missing namespaced share/lib/include links were added only where absent. PostgreSQL binaries, authenticated connections and real DB tests subsequently passed. No OS startup service was registered; this project uses its own cluster under backend `.local-data/postgres`.

A dependency install briefly started in the legacy root was stopped, its partial dependency directory was removed, and its manifest/lockfile remained unchanged. The approved framework upgrade was resolved from a clean separate frontend tree. npm's existing install-script policy was respected; builds pass without weakening it.

React Router emits notices about future v8 flags. The tested/pinned app uses supported v7 behavior; opting into those changes is not part of this phase. The optional legacy runtime/route-manifest diagnostic was deliberately not pursued: the user permits a clean rewrite, legacy source/schema drift is already documented, and this phase verifies the replacement foundation instead. No legacy runtime success is claimed.

## React Native scope and remaining work

The backend and generated contract are independent of web rendering. The reusable client supports bearer transport and stable JSON conventions now. **Backend native login/refresh/revocation, web sessions, CSRF, roles and provider enrollment are Phase 3 work.** OpenAPI security-scheme metadata does not implement authentication.

No React Native app, native SDK/device build, secure-storage integration, deep links, push provider or native realtime adapter has been built/tested. Those require acceptance on the actual future app. The architecture and phase tasks now include those requirements so they will not be added as an incompatible afterthought.

## Local review and source control

- Web development: `http://127.0.0.1:5174` (left running).
- Rust release API: `http://127.0.0.1:4000/api/v1/version` (left running).
- PostgreSQL: project-owned localhost port 5433 (left running).
- Production web mode on port 3001 was verified and then stopped. Worker test processes exit cleanly; no worker/automation is left running.

The user requested a separate local backend Git repository and local commits for both applications. Backend and frontend/shared-client/vault changes are committed separately during handoff, with credentials, database data, dependencies and build outputs excluded. No remote repository was created and no push/publication was performed. Final commit IDs are returned in the chat; inspect `git log -1` in each repository.

**Next phase: Phase 3 — browser/native identity, authorization and provider enrollment. Wait for user instruction.**
