---
project: FindoTrip
date: 2026-11-02
tags: [findotrip, identity, implementation, verification]
---

# Phase 3 — Identity, permissions and provider enrollment

**Phase 3 complete. Stop before Phase 4 until the user authorizes it.** This is the implementation/verification snapshot for 2 November 2026, Asia/Karachi. Legacy application code remains a feature reference; it has not been removed. Both repositories receive local commits; no push/deployment is performed.

Read [[12 - Phase Ledger and Handoff]], [[09 - Implementation Plan]] and [[15 - Web and React Native Architecture]]. The definitive implemented identity contract is `/Users/fidaali/Findo Trip Backend/docs/identity-contract.md`; compiled Rust OpenAPI and both generated TypeScript copies have been updated together.

## Delivered behavior

| Task | Implemented outcome |
|---|---|
| P03-01 | Relational users, same-account provider capabilities, profiles/preferences, browser/native sessions, token purposes, captured mail, throttles, provider applications and immutable decision/audit events |
| P03-02 | Normalized-email generic registration; Argon2id; verification state; browser cookie login/logout; native opaque access/rotating refresh; active-account checks and family replay revocation |
| P03-03 | Shared principal, strict cookie/bearer ambiguity rejection, exact Origin plus synchronizer CSRF for cookie mutations, native direct HTTP without browser context, bounded input, database-backed limits |
| P03-04 | Captured delivery adapter with actual recipient/subject/body inspection, expiring hashed single-use verification/reset, atomic consumption, global session revocation after reset/change |
| P03-05 | Safe current-user DTO, allowlisted own profile/preferences, password reauthentication, device/session management, deactivation policy and operational suspension |
| P03-06 | Property-owner, vehicle-owner and tour-guide drafts/save/resume, validated submission and email-verification gate |
| P03-07 | Basic admin review, request changes/reject/approve, recorded reasons/history, no self-approval, explicit verified-account admin bootstrap CLI |
| P03-08 | Separate web login/register/reset/account/provider/admin routes, SSR current user, role navigation, expired/denied/unavailable states, working account forms |
| P03-09 | PostgreSQL negative/concurrency/ownership tests, direct native API journeys, separate-cookie forwarding, logout/CSRF/replay and both frontend server-mode acceptance |

## Account and permission model

One normalized email = one account. All active users have customer access; approved capabilities add property-owner, vehicle-owner or tour-guide powers to that same account. Administrator is an operationally granted flag. Registration/profile inputs never accept user ID, roles, account status, email verification or admin assignment. Capability changes derive from persisted enrollment decisions. There is no public role/status mutation endpoint.

The principal always resolves through current database account/session state. Mutations lock and recheck the actor; password/reset/status/refresh use compatible user-first locking. Suspended/deactivated users cannot use existing sessions or issue/rotate credentials. An owner sees only their own sessions/enrollments, and cannot revoke another account's session. Administrators can review another user's submitted applications but cannot approve their own.

Unverified users may sign in, edit their account and save drafts; submission requires verification. This is an explicit behavior, not an assumption that registration verifies email. Email is immutable in Phase 3. OAuth/account linking and MFA remain Phase 12.

## Persistence and migration

The additive `202611020001_identity.sql` migration creates:

- `users`: normalized unique email, Argon2id PHC hash, display name, active/suspended/deactivated state, verification/admin flags, explicit preferences.
- `identity_sessions`: account, web/native kind, hashed cookie credential/CSRF, device label, absolute expiry/revocation.
- `native_tokens`: hashed access/refresh credentials, family, purpose, expiry and refresh consumption.
- `account_tokens`: hashed verification/reset tokens, purpose, expiry and consumption.
- `captured_mail`: durable development/test delivery records, with no HTTP mailbox route.
- `identity_rate_limits`: shared fixed-window buckets with hashed bucket keys.
- `provider_enrollments`: unique account/capability application, typed status and allowlisted legal/business fields.
- `identity_audit`: actor, action, subject, reason and timestamp; credential/password values are not recorded here.

Schema metadata advances from `1` to `2`. Explicit migration/check commands passed on the project database, and isolated tests apply migrations to fresh temporary databases. Existing foundation migration was not edited, and no database reset was performed.

```mermaid
flowchart LR
    Web[React Router pages / SSR] -->|HttpOnly cookie + CSRF| API[Rust /api/v1]
    Native[Future native app / shared client] -->|Opaque bearer| API
    API --> Principal[Active account + valid session]
    Principal --> Customer[Customer access]
    Principal --> Capabilities[Approved provider capabilities]
    Principal --> Admin[Operational admin role]
    Capabilities --> Enrollment[Own provider application]
    Admin --> Review[Other submitted applications]
    API --> PG[(PostgreSQL schema 2)]
```

## Credential rules

| Credential | Lifetime / handling |
|---|---|
| Password | 12–128 UTF-8 bytes; Argon2id v19, 19 MiB/two iterations/one lane; random salt; bounded blocking work |
| Web session | Seven days absolute; HttpOnly, SameSite=Lax, host-only, Secure for HTTPS |
| CSRF | Random session-bound synchronizer token; only hash in session row; exact Origin also required |
| Native access | Ten minutes; opaque 32 random bytes; hash-only credential table |
| Native refresh family | Thirty days absolute; each successful use rotates both credentials; hash-only history supports replay detection |
| Verification/reset | Thirty minutes; purpose-specific, atomic single-use, old outstanding tokens invalidated when replaced |

Each account has at most 20 non-revoked sessions; new login revokes the oldest beyond that limit. Device lists expose safe metadata, not tokens/hashes. Logout revokes that session/family. Password change/reset and operational privilege/status changes revoke all existing sessions.

Concurrent refresh has one successful transaction; reuse of the consumed credential then revokes its family, including the winner's new pair. Other devices stay valid. A lost refresh response requires reauthentication: there is intentionally no retry grace interval. Native apps must coordinate exactly one refresh operation and store the new refresh credential in Keychain/Keystore. The shared client neither stores credentials nor automatically retries mutations.

Public native login/refresh use a separate unauthenticated client; do not attach an old bearer token, Cookie or Origin. Protected native operations use the token getter and omit ambient cookies. Browser actions forward the stored cookie only to the fixed configured API origin; two independent Set-Cookie headers survive SSR and proxy paths. Cookie mutations require the stored CSRF hash and exact configured Origin. No browser-Origin requirement is applied to valid native bearer business requests.

## Provider enrollment workflow

Each capability has its own draft on the same account. Partial fields may be saved and resumed. Submission requires verified email, legal/trading names, a phone with supported characters, and a business address. The backend owns all validation and transitions.

`draft → submitted → approved / changes_requested / rejected`. Changes-requested/rejected records can be edited as drafts or resubmitted. Submitted/approved records cannot be overwritten through the owner endpoint. Every decision requires a reason and persists in the owner's history; repeated/stale transitions fail with conflict. The basic admin list returns the newest 100 applications. Full cursor-based admin queues/reporting are Phase 11. Listing/provider-document/media CRUD is Phase 4.

## Web routes and operations

| Route | Behavior |
|---|---|
| `/login` | Browser sign-in; generic invalid/expired credential state |
| `/register` | Customer account registration; generic response and verification instructions |
| `/reset` | Reset initiation and token-based replacement; token is posted, never placed in URL |
| `/account` | SSR current user, verification, profile/preferences, devices/revocation, password change, deactivation |
| `/providers` | Three capability applications, saved drafts/history, submission |
| `/admin` | Permission-aware enrollment review and decisions |
| `/` | Existing real health/readiness status, now linking to account access |

Account responses are no-store. JSON and web form bodies are bounded at 16 KiB. All backend failure bodies carry safe codes/messages/request IDs. React Router's own cross-origin document guard returns 400 before our action guard; wrong CSRF for a valid same-origin cookie session returns 403. Tests confirm a rejected request does not change the profile.

Development defaults: web `http://127.0.0.1:5174`, API `http://127.0.0.1:4000`, database port `5433`. Backend `APP_PUBLIC_ORIGIN` and frontend `WEB_PUBLIC_ORIGIN` must match exactly, including browser port. To test another web origin, change both/restart the API. A production frontend preview on port 3001 does not automatically become another allowed Origin.

From the backend directory:

```sh
cargo run --locked --bin identity-admin -- mailbox person@example.test
cargo run --locked --bin identity-admin -- grant-admin person@example.test
cargo run --locked --bin identity-admin -- set-status person@example.test suspended
cargo run --locked --bin identity-admin -- set-status person@example.test active
```

Register and verify first, then grant admin. No default privileged account/password exists. The CLI refuses admin bootstrap for unverified/inactive users and revokes earlier sessions on privilege/status changes. Operational status changes cannot silently reactivate deactivated users or disable an administrator. CLI output containing captured mail is sensitive test data and is not committed.

## Verification evidence

**34 passing tests/journeys in total:** 19 backend and 15 web/shared/integration. Opt-in database tests were actually run; they are not merely counted as ignored tests.

| Check | Actual result |
|---|---|
| Rust format, all-target strict Clippy | Pass; warnings denied |
| Default backend suite | Nine pass: two config, five HTTP, one production-mail guard, one worker lifecycle |
| Explicit schema/database suite | Two pass against disposable databases |
| Explicit identity suite | Eight pass against disposable databases |
| Debug and release binaries | Compile successfully, including operations CLI |
| Compiled OpenAPI / generated DTOs | Deterministic export and both TypeScript copies checked |
| Web formatting, lint and route/TypeScript checks | Pass, shared package included |
| Frontend production build | Pass; separate browser/SSR artifacts |
| Frontend/shared unit/config suite | Eleven pass |
| Development/production proxy checks | Two pass; credentials, streaming and safe outage behavior |
| Real development/production frontend journeys | Two pass against actual Rust + temporary PostgreSQL databases |
| Visual browser review | Hydrated sign-in produced authenticated account; screenshot saved |

The eight identity tests cover normalized registration and duplicate handling, Argon2 hashes, strict profile allowlists, forged admin fields, web cookies/Origin/CSRF/logout, bearer ambiguity, rotation and stale-access rejection, replay revocation/device isolation, concurrent refresh, single-use/expired reset and verification including races, suspension/deactivation, password reauthentication, cross-owner device denial, all three provider roles, rejection/request-changes/approval, no self-approval, submission verification gate, rate limiting and body bounds.

The two full-stack journeys create `findotrip_e2e_*` databases, run real migrations, spawn actual Rust and frontend processes on temporary loopback ports, inspect captured messages using the real CLI, verify/register/login, confirm two Set-Cookie headers and authenticated SSR, deny cross-origin/wrong-CSRF changes, update profiles, test direct native and proxied cookie APIs, save/submit provider drafts, bootstrap admin and approve through the actual admin form, rotate native credentials, log out, reset/revoke and reject reset replay. They stop their own processes and drop their own databases. Both frontend modes use backend `APP_ENV=test`; this is not a production-backend security/deployment test.

The first identity run encountered a stopped PostgreSQL process and failed to connect; the project-owned cluster was restarted, then the real suites passed. The first web transport run lacked sandbox localhost-listen permission; rerunning with the required local execution access passed. Initial lint and one acceptance expectation (framework CSRF 400 versus custom 403) were corrected. No security guard was disabled to obtain a passing result.

Browser screenshot: `Evidence/phase-3-account.jpg`, synthetic `phase3.review@example.test` account with no admin role. After hydrated sign-in, provider forms were inspected. Browser control became unavailable during the final draft interaction after a new message; no browser draft-save success is claimed. Automated real-server acceptance separately verifies draft persistence and submission in both modes. Screenshot contains no session/refresh/reset credentials.

Reproduce full-stack acceptance from the frontend, after `cargo build --locked --bins` in the backend and `npm run build` in the frontend:

```sh
TEST_DATABASE_ADMIN_URL=postgres://findotrip:findotrip_local@127.0.0.1:5433/postgres \
PSQL_BIN=/opt/homebrew/opt/postgresql@18/bin/psql npm run test:identity
```

`BACKEND_ROOT` and `PSQL_BIN` support other checkout/install locations. Backend CI now runs identity PostgreSQL tests explicitly. Standalone frontend CI runs unit/proxy and contract/build gates; cross-repository acceptance is currently local because no remotes/checkouts are configured. GitHub Actions itself was not run remotely.

## Scope and remaining gates

- Captured mail is a real local test delivery adapter, not outbound email. Production identity startup deliberately refuses it. Real mail delivery and production activation remain Phase 12/14 gates.
- OAuth/PKCE, MFA, real mobile UI/device/secure-storage builds, listing/media/document management, booking, payment and chat are not implemented here. Native login/refresh/authorization is implemented and tested through the shared HTTP contract; future device acceptance is still required.
- Deactivation disables access and revokes credentials; it is not hard deletion. Records remain for reviewed operations. No automatic production retention/erasure/purge policy is claimed. Audit/token/mail retention and legal/business handling must be settled before deployment and later booking/finance references.
- Fixed-window throttles use conservative per-email/account/global buckets stored in PostgreSQL. Edge/IP abuse controls, tuning/support recovery, cursor-based admin queues, audit reporting and scale/load testing remain later administration/deployment work.
- No default admin, production service, external mail, cloud secret, push or remote Git publication was created. Legacy source/manifests remain untouched.

## Phase boundary and handoff

Both repositories are locally committed on their existing `codex/` branches. Exact commit IDs are reported in the chat and `git log -1`; avoiding self-referential commit hashes keeps this report reproducible. `Inventories/phase-3-checks.json` and `Inventories/phase-3-source-manifest.json` record machine-readable checks and source hashes.

Next phase is **Phase 4: catalog, listing lifecycle, media and discovery**. Reinspect both worktrees and the ledger, then implement the listing/media/provider-ownership gates from the plan. Do not silently start it after this report.

## Account recovery follow-up

Signed-in visits to `/reset` lead to the authenticated change-password form. The signed-out page focuses on requesting instructions and submitting a reset token. It accepts surrounding whitespace from a pasted token, explains rejected or reused tokens, and replaces the form with a sign-in link after success. The action response stays no-store and does not echo the token. Requests for eligible and unknown accounts use the same customer-visible confirmation.

Rust validates a browser Origin when present on both the reset request and submission. Native clients can continue sending neither an Origin header nor session credentials. The full web journey confirms that reset rejects the old password, accepts the new one, and revokes the prior native session. The local mailbox fixture verifies delivery to the development capture, with production email still external.
