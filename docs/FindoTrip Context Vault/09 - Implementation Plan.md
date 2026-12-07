---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, planning, rewrite]
---

# Implementation Plan

## How this plan will be executed

This is a **clean rewrite**, with old source used as a feature reference. No production traffic, old route compatibility, MongoDB data migration or dual-write rollout is assumed. A phase includes backend, frontend and meaningful tests for the functionality it delivers. Frontend work must not be postponed until all backend work is finished.

Each phase is divided into tasks for future execution in this chat or user-requested separate chats. These are planning task IDs, not chats or background jobs already created. Tasks may span multiple sessions. No phase is complete just because a scaffold or a screen exists.

At the end of each phase, update [[12 - Phase Ledger and Handoff]] with actual work, files, schema/contract changes, test commands/results, limitations, decisions, and the proposed next phase. Then **stop and wait for the user to say to proceed**. Do not automatically start the next phase or schedule continuations.

The backlog contains **128 implementation tasks across 15 implementation phases**, plus the completed Phase 0 analysis tasks.

## Sequence and dependency map

```mermaid
flowchart TD
 P0[0 Analysis and planning] --> P1[1 Code-only foundations]
 P1[1 Code-only foundations] --> P2[2 Installation and verification]
 P2[2 Installation and verification] --> P3[3 Identity and providers]
 P3[3 Identity and providers] --> P4[4 Catalog and media]
 P4[4 Catalog and media] --> P5[5 Pricing and inventory]
 P5[5 Pricing and inventory] --> P6[6 Booking lifecycle]
 P6[6 Booking lifecycle] --> P7[7 Payments and finance]
 P7[7 Payments and finance] --> P8[8 Customer workspace and reviews]
 P8[8 Customer workspace and reviews] --> P9[9 Chat and notifications]
 P9[9 Chat and notifications] --> P10[10 Support and trust]
 P10[10 Support and trust] --> P11[11 Administration and reporting]
 P11[11 Administration and reporting] --> P12[12 Content and integrations]
 P12[12 Content and integrations] --> P13[13 System acceptance]
 P13[13 System acceptance] --> P14[14 Deployment readiness]
 P14[14 Deployment readiness] --> P15[15 Legacy removal and closeout]
```

The ordering is a default, not a requirement to block independent design. If the user prioritizes another feature, adjust dependencies and the ledger before starting it. Booking/money/inventory must retain their correctness dependencies.

## Phase 0 — Analysis and context vault

**Goal:** establish a trustworthy requirements reference and a long, reviewable implementation plan before code replacement.

- [x] P00-01 Inventory source, schema, route/module candidates, UI, tests, scripts and docs.
- [x] P00-02 Trace critical auth, listing, room, booking, payment, review, chat and support flows.
- [x] P00-03 Classify concrete behavior, partial behavior, simulations and declarations.
- [x] P00-04 Create a new Obsidian vault with linked notes and a visual context wall.
- [x] P00-05 Record clean-rewrite scope and separate backend/frontend architecture.
- [x] P00-06 Recommend Rust stack, data design, contracts and invariant strategy.
- [x] P00-07 Define feature traceability, tasks, acceptance, risks and phase handoff.

**Deliverables:** this vault, generated evidence inventories and backend handoff README.

**Exit gate:** links/canvas/JSON validate; counts reconcile with source scan; user can open the vault and see what exists, what is incomplete, how the rewrite will proceed and what Phase 1 will do. No Rust backend or rewritten frontend is represented as implemented at this stage.

## Phase 1 — Code-only backend/frontend foundations

**Scope revised at the user's request on 29 October 2026:** slow connectivity makes large toolchain/package/image downloads unsuitable now. Deliver the foundation source first. Installation, dependency resolution, generated artifacts and full runtime verification move to a new Phase 2. The original identity phase and later phases shift up by one. No deferred verification is represented as passed.

**Goal:** complete reviewable source for two separate applications and their supporting setup/contract/test code, without downloading dependencies.

- [x] P01-01 Record code-first scope, existing tooling and proposed Axum/PostgreSQL/SQLx/Remix decisions; preserve legacy application source.
- [x] P01-02 Write Rust API/worker/config/error/request-ID/tracing/graceful-shutdown source in the sibling backend directory.
- [x] P01-03 Write a separate Remix/TypeScript/Tailwind frontend/status page with isolated package/config inputs and reused local brand assets.
- [x] P01-04 Write PostgreSQL Compose, explicit SQLx migration/check/guarded fixture commands and disposable database test source.
- [x] P01-05 Write liveness/readiness/version handlers and OpenAPI export source; clearly label hand-authored contract/types as bootstrap pending generation.
- [x] P01-06 Write fixed-origin SSR transport and same-origin development/production API proxies with streaming-compatible timeout configuration.
- [x] P01-07 Write config/HTTP/database test suites, blocking CI definitions, contract import/generation/drift scripts and setup documentation.
- [x] P01-08 Run only dependency-free local checks supported by the existing Node/Python tools; record actual results and pending checks.
- [x] P01-09 Update this plan, the phase ledger and feature mapping for the new verification phase; stop before Phase 2.

**Deliverables:** backend and frontend source, draft OpenAPI snapshots/bootstrap types, test source, local database configuration, CI definitions and developer documentation.

**Exit gate:** source and setup files exist, available offline/local checks pass, no further downloads are active, and all unperformed compilation/build/generation/database/browser checks are explicitly listed. This gate does **not** claim the apps are runnable or that Rust/Remix compile yet.

## Phase 2 — Toolchain installation, generation and runtime verification

**Depends on:** Phase 1 and a new user instruction to proceed when connectivity is suitable.

**Goal:** turn the source foundation into two independently runnable, validated applications with locked dependencies and real database readiness.

- [x] P02-01 Confirm download budget/connectivity, verify/install Rust stable/Cargo/rustfmt/clippy and choose one database runtime: native PostgreSQL OR Docker/Colima/Compose. Avoid installing both database stacks unnecessarily.
- [x] P02-02 Resolve backend crates and frontend npm dependencies; generate and commit `Cargo.lock` and `frontend/package-lock.json`. Record exact toolchain and resolved versions. Review/fix dependency compatibility with source.
- [x] P02-03 Run Rust formatting, Clippy, config/HTTP tests and all binary builds; fix compiler/runtime errors found in the code-only draft.
- [x] P02-04 Start an isolated local PostgreSQL instance, run migrations/check/fixtures twice, verify development fixture production guard and execute disposable-database integration tests.
- [x] P02-05 Export authoritative OpenAPI from compiled Rust DTOs/routes; replace the bootstrap draft; import frontend snapshot and generate real TypeScript types. Review diffs and make both contract drift checks pass.
- [x] P02-06 Extract and verify the framework-neutral web/native API client and generated DTOs; document browser cookie versus native bearer/refresh architecture for Phase 3. Run frontend formatting/lint/typecheck/transport tests/production build; fix source and generated type incompatibilities. Verify no backend persistence/secrets enter client build.
- [x] P02-07 Start both actual applications and verify status page, version endpoint, fixed-origin SSR and browser proxy. Stop the database and API in turn to verify accurate failures and bounded requests.
- [x] P02-08 Verify both dev and production proxy modes, graceful shutdown, backend structured errors/request IDs, startup config validation and streaming-compatible proxy behavior. Live SSE events are still a later communication feature.
- [x] P02-09 Run CI-equivalent commands locally, verify fresh documented startup instructions and record exact results/environment/ports. Do not suppress failing checks or accept missing lockfiles/bootstrap artifacts.
- [x] P02-10 If feasible without expanding scope, record legacy Remix route-manifest/build/type diagnostics in an isolated reference environment; do not repair abandoned legacy features to unblock the new app. Report this optional diagnostic separately.

**Acceptance:** both apps build/start independently; real PostgreSQL readiness is accurately reflected by the frontend; DB/API outages are honest; errors carry request IDs; generated clients/contracts reproduce; CI-equivalent gates pass; no identity/booking capability is claimed yet.

**Phase report:** exact versions/locks, checks, browser evidence, actual setup limitations and proposed identity phase. Stop before Phase 3.

**Verified outcome:** all required Phase 2 tasks pass; the optional P02-10 legacy diagnostic was assessed and intentionally not run. See [[16 - Phase 2 Verification Report]].

## Phase 3 — Accounts, sessions, permissions and provider enrollment

**Depends on:** Phase 2.

**Goal:** secure identity and role-aware provider enrollment end to end.

- [x] P03-01 Finalize users, role assignments/provider capability model, profiles, sessions, reset tokens, preferences and audit foundations. Define customer access for providers without duplicate email accounts.
- [x] P03-02 Implement normalized-email registration, Argon2id hashing, verification state, browser cookie login/logout and native short-lived bearer access tokens with hashed device-scoped rotating refresh sessions, atomic replay detection/revocation and inactive/suspended account checks.
- [x] P03-03 Resolve cookie and bearer transports into one principal/permission model; reject ambiguous credential combinations. Add origin/CSRF protections for cookie credentials, native access without browser Origin requirements, bounded input/body sizes and login/reset rate limits.
- [x] P03-04 Implement password change/reset with hashed single-use expiring tokens and atomic consumption. Use test mail delivery adapter and inspect the actual message; avoid account enumeration.
- [x] P03-05 Implement current-user/profile/preferences APIs with DTO allowlists. Add reauthentication for sensitive account actions and define account deactivation/retention behavior.
- [x] P03-06 Implement property-owner, vehicle-owner and tour-guide onboarding with validated personal/business fields, draft/save/resume and submission states.
- [x] P03-07 Implement basic admin approval/request-changes/rejection for provider enrollment, preserving decision history; bootstrap initial admin via dev/operations CLI.
- [x] P03-08 Build frontend login/register/reset/profile/onboarding pages and role navigation, including session expiry and denied-access states.
- [x] P03-09 Add browser/native auth, refresh rotation/replay/revocation and permission integration tests across every role and cross-owner attempts. Verify SSR receives session state, multiple `Set-Cookie` handling, logout and CSRF rejection.

**Integration policy:** password reset uses a real test inbox or captured test transport. OAuth and full MFA can follow in Phase 12; they are not silently claimed in Phase 3.

**Acceptance:** each persona can register/login and see only permitted areas; provider draft resumes; admin decisions persist; inactive users cannot mutate; reset token cannot be replayed; sensitive fields never appear in API payloads; forged role/user IDs do not grant access.

**Verified outcome:** Phase 3 complete; see [[17 - Phase 3 Identity Report]] for implemented identity policies, all 34 checks/tests, exact scope and remaining production/mobile gates. Stop before Phase 4.

## Phase 4 — Catalog, listing lifecycle, media and discovery

**Depends on:** Phase 3.

**Goal:** real provider-managed listings and a customer-facing marketplace for all three services.

- [x] P04-01 Migrate common listings/provider ownership and typed property/room/vehicle/tour detail tables. Define publishable state versus approved state and soft archive behavior.
- [x] P04-02 Implement property CRUD including locations, property type, facilities, policies, room descriptors, capacities, bed configuration and initial rates.
- [x] P04-03 Implement vehicle CRUD including specifications, location, pricing options, driver/insurance/deposit policy and required credential metadata.
- [x] P04-04 Implement tour CRUD including itinerary, duration, language, inclusions/exclusions, requirements, media and initial shared/private departure policy.
- [x] P04-05 Implement media upload initiation/completion, file type/size checks, object ownership, public listing transformations and private provider documents. Integrate a local durable adapter and configurable object storage.
- [x] P04-06 Implement listing submission, approval/request changes/rejection, publication/unpublication and archive, with audit and ownership checks. Prevent provider self-approval.
- [x] P04-07 Implement catalog/detail/search endpoints: approved/published visibility, query/location/type/amenities/rating/price filters, sorting, bounded pagination and stable totals.
- [x] P04-08 Build home/catalog/detail/gallery/provider profile screens and provider CRUD forms for all three categories. Show empty/error states using actual data; no random badge/rating/availability values.
- [x] P04-09 Add discovery fixtures and tests: hidden/rejected listing never public; other provider cannot edit or use media; attachment URL returns stored bytes; pagination has no gaps/duplicates for fixed data.

**Boundaries:** date-aware availability is Phase 5. Do not show a false “available” result before that contract exists. Keep useful destination/service content as fixture/config content until content management is delivered.

**Acceptance:** each provider creates/edits a listing; admin approves; customer finds it and opens details with actual media; changes persist across reload; rejected/private objects remain inaccessible; room deletion/archive respects references.

**Verified outcome:** Phase 4 complete; see [[18 - Phase 4 Catalog Report]] for exact fields, local/S3 storage evidence, all 43 tests/journeys and remaining deployment gates. Stop before Phase 5.

## Phase 5 — Inventory, calendars and authoritative pricing

**Depends on:** Phase 4.

**Goal:** one capacity model and one quote engine for every service.

- [x] P05-01 Freeze service date/time/timezone conventions, stay half-open date ranges, vehicle turnaround and shared/private tour rules using fixtures.
- [x] P05-02 Implement canonical room-night capacity/blocks and restrictions, including units, min/max stay and deterministic locking order. Define safe capacity-reduction behavior.
- [x] P05-03 Implement vehicle availability intervals with overlap constraints and buffers, and tour departures with seat capacity and guide scheduling rules.
- [x] P05-04 Implement base rates, property/room-scoped daily overrides, seasonal weekday/priority rules, event multipliers, eligibility discounts, fees/tax policy and explicit integer rounding.
- [x] P05-05 Implement price quotes with expiry/version, immutable itemized snapshots and validated requested options. Ignore/reject submitted total prices.
- [x] P05-06 Implement provider/admin date and bulk-edit commands, price/availability calendars, alternative-date suggestions and date-aware catalog filtering.
- [x] P05-07 Build frontend availability picker/calendar, pricing breakdown and provider inventory/pricing controls. Clearly show not configured, blocked, sold out and changed price states.
- [x] P05-08 Add invariant/property tests for date ranges, cross-property pricing isolation, tie-breaking, rounding, stay restrictions, capacity constraints and DST/timezone boundaries.

**Acceptance:** quote totals are reproducible; another property cannot affect a quote; back-to-back stays/vehicles obey intervals; changing capacity cannot invalidate existing allocation silently; calendar and search agree; failed bulk edits have defined atomic behavior.

## Phase 6 — Booking holds, lifecycle and cancellation

**Depends on:** Phase 5.

**Goal:** correct booking operations for stays, vehicles and tours before gateway integration.

- [x] P06-01 Add common booking aggregate/typed details, state history, inventory allocations, idempotency records and transactional outbox.
- [x] P06-02 Implement quote-to-hold transaction for room nights, vehicle intervals and tour seats. Validate quote actor/expiry, listing/provider state, guest counts/options and service identity.
- [x] P06-03 Define and implement hold expiration, provider acceptance/rejection, customer cancellation, admin override, completion and no-show transitions with permission checks.
- [x] P06-04 Implement booking read/list/detail/history and provider calendar projections; no generic unrestricted status patch.
- [x] P06-05 Implement cancellation-policy snapshots, refund entitlement calculation, capacity release and pending refund command without falsely recording a gateway refund.
- [x] P06-06 Implement worker claim/retry/idempotency for hold-expiry and booking notification outbox. Ensure side-effect failure does not erase a successful committed booking.
- [x] P06-07 Build checkout/guest details/hold countdown/confirmation/history screens and provider booking operations for all three service types.
- [x] P06-08 Add concurrent allocation tests and failure injection. Same request retries return the same booking; payload mismatch with reused key returns conflict; exactly one last-unit customer wins; no partial multi-night allocation survives.

**Acceptance:** all three services complete a booking lifecycle with explicit test/offline payment state, expiration releases capacity exactly once, unauthorized transitions fail, interrupted side effects retry, and tests prove no overselling under concurrency.

**Boundary:** online payment screens must not present an actual charge as performed until Phase 7.

## Phase 7 — Payments, refunds, commissions and provider finance

**Depends on:** Phase 6; real sandbox credentials where needed.

**Goal:** verified payment state and auditable financial operations.

- [ ] P07-01 Resolve business collection/settlement ownership, settlement currencies, gateway eligibility, cancellation fees and gross/platform/provider-net definitions before accounting implementation.
- [ ] P07-02 Implement gateway adapter interface and real sandbox checkout/intent for selected first provider. Prefer hosted payment entry; backend/frontend do not persist card PAN/CVC.
- [x] P07-03 Implement signed raw-body webhook verification, unique receipt storage, amount/currency/booking validation, replay protection and asynchronous reconciliation. Define late/out-of-order events.
- [x] P07-04 Implement offline payment selection/evidence/authorized confirmation as a separate flow, plus failure, authorization/capture, cancellation and partial/full refunds.
- [x] P07-05 Add auditable ledger transactions/entries, commission policy snapshots, provider balances and admin adjustments. Enforce per-currency balance and transaction uniqueness.
- [x] P07-06 Implement payout requests/reservations/approval/process evidence/failure/reconciliation; prevent duplicate allocation of payable funds. Include commission dispute workflow.
- [x] P07-07 Integrate JazzCash only with actual merchant documentation/test credentials; otherwise mark disabled with a documented dependency. This is a scoped incomplete integration, not a fake success handler.
- [x] P07-08 Build checkout result/pending/error/refund screens, customer receipts, provider earnings/commission/payout pages and initial admin finance screens.
- [ ] P07-09 Test duplicate/invalid/forged/out-of-order callbacks, browser-return tampering, wrong amount/currency, timeout after capture, late paid expired hold, partial refunds, repeated payouts and balance reconciliation.

**Local status:** Implementation and local protocol/finance tests are available. P07-01 still needs commercial policy and account eligibility confirmation. P07-02 and P07-09 require real Stripe sandbox evidence, including PKR capture and refund reconciliation. JazzCash is explicitly disabled as specified in P07-07. See [[22 - Phase 7 Finance Report]].

**Acceptance:** a real sandbox payment reaches captured state only through verified provider evidence; merely loading confirmation cannot pay; all statements reconcile to stored ledger facts; refund/payout status reflects actual adapter/evidence state.

**Gate policy:** if required credentials are missing, report remaining provider-specific tasks as blocked/incomplete and ask the user for the necessary configuration. Do not label the whole phase fully complete by substituting production-like fake payments.

## Phase 8 — Customer workspace, favorites, reviews and preferences

**Depends on:** Phases 3–7.

**Goal:** complete personal travel management and trusted reputation.

- [x] P08-01 Implement current-user booking summaries/history/detail filters, receipts/vouchers and saved favorites across service categories.
- [x] P08-02 Implement typed persisted profile, notification/chat/privacy/appearance preferences with reload verification; address draft preference APIs returning success without saving.
- [x] P08-03 Implement eligible-booking review creation with unique booking constraint, matching service/customer binding, category scores, photos, and edit/delete policy.
- [x] P08-04 Implement provider replies and report/flag actions with strict own-service permissions, plus public visible rating aggregates and reconciliation.
- [x] P08-05 Implement review invitations/reminders via durable jobs and correct recipients/preferences. Remove duplicate `ReviewRequest` concepts or implement one explicit invitation table.
- [x] P08-06 Implement privacy export/deactivation/deletion requests with reauthentication, domain retention and safe download lifetime.
- [x] P08-07 Build account dashboard/favorites/review/profile/settings screens and provider review management; accessible error/empty/success states.
- [x] P08-08 Test cross-customer/cross-provider attacks, cancelled/future service reviews, duplicate submission races, photo access, moderation/rating consistency and settings persistence.

**Acceptance:** all displayed personal data comes from the API, favorites survive reload, users review only their own eligible service, replies are ownership-scoped, and disabled/hidden review state is consistently reflected in aggregates.

## Phase 9 — Chat, real-time notifications and offline behavior

**Depends on:** identity/catalog/bookings/outbox/media.

**Goal:** coherent private and guest messaging with reliable live updates.

- [x] P09-01 Implement normalized conversation memberships, message/revision/receipt tables and attachment references; decide booking/service contextual conversation uniqueness.
- [x] P09-02 Implement list/history/send/reply/edit/delete/archive/hide/search commands with membership/actor checks and stable pagination.
- [x] P09-03 Add `client_message_id` idempotency, atomic conversation tracking and monotonic read receipts/unread projections. Do not increment JSON counters by competing read-modify-write operations.
- [x] P09-04 Implement notification inbox, mark-read/preferences and SSE events from outbox with event IDs, authorization, bounded queue, heartbeat, disconnect cleanup and reconnect/refetch contract.
- [x] P09-05 Implement typing/presence TTL and multi-tab/multi-session behavior; use shared fanout/presence if running more than one process. Never persist ephemeral typing as durable history.
- [x] P09-06 Implement scoped visitor support session, visitor conversation access and anti-spam controls without reusing verified users based on typed email alone.
- [x] P09-07 Build responsive desktop/mobile conversations, floating support entry, unread badges, attachment previews and browser notification permission UX.
- [x] P09-08 Implement offline send queue with replay deduplication. Use IndexedDB for attachment blobs or prompt to reattach after reload; avoid JSON-serializing `File` objects. Initialize browser APIs safely under SSR.
- [x] P09-09 Test membership isolation across every operation, disconnect leaks, multiple replicas/tabs, reconnect without duplicates, denied attachments, guest identity tampering, edit/read race and offline retries.

**Acceptance:** two isolated browser contexts exchange and read messages through real backend data/events; disconnect/reconnect does not lose durable history or duplicate sends; strangers cannot read/send by knowing IDs; guest chat cannot impersonate an existing account.

## Phase 10 — Support operations, approvals, safety and moderation

**Depends on:** chat/media/notifications, provider/catalog approval foundations.

**Goal:** real support and trust operations including advanced existing UI intents.

- [x] P10-01 Implement support ticket categories/priorities/states, assignment/history, public replies, attachments, resolution/reopen and satisfaction.
- [x] P10-02 Store internal notes separately; enforce distinct response DTOs and event visibility. Add ticket/customer/provider/admin access matrix.
- [x] P10-03 Implement canned/response templates, status/quick actions, additional-document requests and approval-linked support context.
- [x] P10-04 Implement scheduled broadcasts, recipient targeting, delivery/read tracking and idempotent fanout with preferences.
- [x] P10-05 Define versioned SLA policies/business-hours handling and an explicit limited automation rule schema. Implement scheduling/execution logs/retry, loop prevention and dry run; no arbitrary untrusted code execution.
- [x] P10-06 Implement blocking, abuse reports, flags/violations, escalation, temporary suspension, permanent ban and appeals/review records as policy requires.
- [x] P10-07 Implement message/review/listing moderation, audit search/export and retention rules; use clear rule-based labels for heuristics.
- [x] P10-08 Build support workspace/queues/ticket detail/internal notes/templates/broadcasts/automation/SLA/moderation UI and provider/customer support views.
- [x] P10-09 Test unauthorized notes/attachments, automation duplicates/loops, invalid transitions, suspended-user actions, broadcast targeting and auditable admin overrides.

**Acceptance:** ticket lifecycle and escalation work with real persisted state, internal notes never leak, automation shows real execution records, and approval decisions/safety actions have traceable actor/history.

## Phase 11 — Administration, configuration and real reporting

**Depends on:** domain facts from prior phases.

**Goal:** coherent administrator controls and trustworthy metrics.

- [x] P11-01 Complete role/user/provider management, filtered lists/detail, verification, suspension and audit; no debug account inspection routes.
- [x] P11-02 Complete property/vehicle/tour/room service management, approval history, featured status, publication and safe archive/delete commands. Listing controls, approval history, and allocation-safe listing and room soft archival verified.
- [x] P11-03 Complete unified booking administration, status queues/detail/calendar and restricted overrides that use the same domain services as provider/customer operations. Verified with the Pakistan-time weekly calendar and existing staff detail/actions.
- [ ] P11-04 Consolidate platform settings, feature flags, limits, maintenance state, gateway configuration references, email templates and notification/security settings into typed APIs. Store secret references, not returned raw secrets. Booking hold, registration and submission controls, revision checks, and audit verified. Runtime integration indicators expose configuration state without credentials. Verification and reset templates and the inquiry alert preference have audit and revision checks. The active-session ceiling is configurable and enforced at sign-in. Additional typed settings remain open.
- [ ] P11-05 Define reporting measures: gross/captured/refunded/net amounts, booking conversion, cancellation/occupancy/seat utilization, provider performance, response time/rate and support SLA. Specify period/timezone and event definitions. First booking, payment and support measures verified. Booking conversion and post-confirmation cancellation measures use the original hold cohort and event cutoff. Provider decision rate and response time verified. Current booked capacity for room nights and shared tours verified. Elapsed-hour and versioned business-hours support outcomes are reported separately. Schema 33 records capacity and service-time revisions for room nights and shared tours. The admin report and CSV include booked utilization at service start for covered past dates. Historical reports and exports include booked units with completed or no-show booking outcomes. The report page and CSV explicitly label individual attendance unavailable, verified in the production HTTP acceptance journey. Individual attendance and the remaining measures stay open.
- [ ] P11-06 Build reporting queries/materialized views/jobs, pagination/export and freshness metadata. Replace all random/mock analytics and label unavailable measurements. Initial bounded report and freshness timestamp verified. Administrator aggregate CSV verified. Historical utilization reconciles against a local volume fixture with 550,800 revisions. Additional metrics and hosted-volume checks remain open.
- [ ] P11-07 Add error/activity/audit views, real job/infrastructure health, request lookup and safe diagnostics. Backup/restore and network controls must correspond to actual operator mechanisms, not dummy status rows. Worker job status and booking notification backlog counts are implemented, including scheduled and retrying entries and the earliest due attempt. Operations also reports due announcements and the next scheduled delivery. Audit history for account, listing, and setting changes is implemented. Redacted request lookup is shared across API processes with a 24-hour expiry. PostgreSQL backup, archive inspection, and transactional restore are available through the operator CLI and verified locally on schema 32. Hosted infrastructure health and network controls remain open.
- [x] P11-08 Build responsive admin navigation/dashboard/user/listing/booking/finance/reports/configuration/operations screens with explicit permissions. The shared admin navigation groups marketplace, platform, and support destinations and marks the current route. The dashboard, accounts, operations, and finance access boundaries have SSR acceptance coverage. Production Chromium checks verified 12 routes at 320, 390, 768, and 1280 pixels, including keyboard operation of the compact administration menu.
- [ ] P11-09 Test each metric against known fixtures/ledger totals, setting validation/redaction, restricted exports and denied non-admin mutations. Acceptance verifies configured Stripe and mail flags with synthetic runtime values, settings validation, and anonymous and non-admin denial for report and audit downloads. Exact fixture totals cover offline and Stripe reporting, including refund dates and cutoff boundaries, plus provider and support response times. The business-hours SLA API and CSV reconcile all five versioned outcomes, including cutoff and reopening cases. Booking conversion and cancellation rates reconcile against a mixed hold cohort in the API and CSV. Broader metric reconciliation remains open.

**Acceptance:** admin metrics can be reconciled to facts, no chart uses random numbers, settings influence actual behavior, private configuration is not exposed, and every admin mutation records actor and scope.

## Phase 12 — Content, travel utilities and remaining integrations

**Depends on:** core domains and admin foundation.

**Goal:** finish the remaining feature reference coverage without misrepresenting marketing UI as backend functionality.

- [x] P12-01 Job posting creation, editing, publication, expiry, archival and external application links verified. FindoTrip makes no application count claim.
- [ ] P12-02 Implement contact/feedback/partnership/issue inquiries with stored submissions, abuse controls, admin triage and queued delivery. Report/emergency pages must distinguish submitted reports from emergency response services. Contact, feedback, partnership, and site issue submissions reach a private admin queue. Legacy partnership, feedback, and reporting URLs open the matching contact category. Staff can filter by category and status, page through matching records, and inspect triage audit history. A configured recipient can receive a queued alert with the inquiry reference and category only. PostgreSQL acceptance verifies backoff and idempotent retry through the mail transport against a local HTTP fixture. Real provider delivery remains open.
- [ ] P12-03 Rebuild legal/help/about/team/press/investor/travel-tip/accessibility pages; choose static versioned content or admin-managed pages, and preserve relevant SEO/sitemap/robots behavior with new routes. About, Help, Accessibility, Travel Tips, Press, Team, Investor Inquiries, Privacy and Account Data, and Cookies and Browser Storage are available as versioned content with metadata. Team and investor pages provide contact routes. Terms of Service remains open. Public page and published listing sitemaps and robots rules implemented.
- [ ] P12-04 Integrate weather and geocoding with cache, timeouts, bounds, rate limits and visible source/staleness. Integrate currency display with explicit approximate fallback and supported currency validation. Weather for six Pakistan destinations is implemented with bounded requests, caching, and visible source. The weather cache now enforces its 128-entry limit even when all entries have pending provider requests, with a concurrency regression test. PKR currency estimation uses dated rates with an explicit cached fallback. Pakistan destination search is implemented for an authorized, configured geocoder. Both web modes exercise a loopback HTTP geocoder, including input validation, country and coordinate filtering, and cached repeat searches. Live geocoder acceptance remains open.
- [x] P12-05 Booking ICS export implemented and verified. Google and Outlook calendar synchronization is deferred. The export provides a downloadable snapshot, and the legacy sync function was a placeholder.
- [ ] P12-06 Implement Google/Facebook login and safe account linking with verified provider subject/state/callback handling. Schema 35 persists unique provider subjects and supports transactional account creation from a verified email or explicit linking to a reauthenticated local account. PostgreSQL tests cover concurrent registration, email collision, missing verified email, and suspended accounts. Schema 36 adds five-minute, single-use callback state bound to the provider and browser, with a server-side code verifier. Linking also requires the original active web session. PostgreSQL tests cover replay, expiry, mismatched bindings, and revocation. A Google provider adapter exchanges authorization codes with PKCE and reads the verified subject from Google UserInfo. Only verified Gmail or Workspace addresses qualify for automatic registration. The Facebook adapter exchanges authorization codes and verifies the app ID, token type, validity, and app-scoped subject against Meta. It returns no verified email, so Facebook requires explicit linking until a local email-verification enrollment flow is available. Both adapters pass loopback tests. The Rust OAuth routes advertise configured providers, start authorization with a browser cookie, and use standard browser session issuance on sign-in. Linking checks CSRF, the local password, and the original session. PostgreSQL route coverage verifies origin rejection, disabled providers, callback cancellation, and replay. The login and account pages expose configured providers. Both web modes verify provider visibility, browser redirects, and forwarding of the linking password and CSRF token to Rust. Expired browser sessions do not block a fresh social sign-in. A Google loopback callback creates a usable browser session, allows repeat sign-in by subject, rejects email collision and unverified email, and leaves one account. A Facebook loopback callback rejects registration without verified email, links only with the local password, CSRF token, and original browser session, and later signs in to the same account. Missing verified email and email collisions lead to local registration or sign-in and explicit linking, with browser and PostgreSQL tests. Cancelled and failed provider exchanges return to login or account with retry guidance and clear the one-time browser cookie. Schema 37 adds a browser-bound email challenge for social enrollment. PostgreSQL verifies that an account is created only after email proof and that concurrent replay yields one completion. With outbound mail configured, the callback opens a browser form to request and verify an email code. PostgreSQL verifies callback-to-session enrollment and replay rejection. Both web modes verify form rendering, cookie forwarding, and redirect to the workspace. Live provider and live verification email acceptance remain open. Neither provider is configured in the local environment.
- [x] P12-07 Complete MFA enrollment/challenge/recovery and lockout controls if retained as product requirements. The Rust foundation verifies RFC 6238 authenticator codes and encrypts each secret with AES-256-GCM bound to the account. Unit tests cover standard vectors, time-window and replay rules, and tampered ciphertext. Schema 38 stores encrypted pending and confirmed enrollment, the last accepted time step, and hashes of eight single-use recovery codes. PostgreSQL verifies that confirmation requires a correct code, confirmed secrets cannot be replaced by a new enrollment, and concurrent recovery code reuse succeeds once. Password sign-in on web and native requires a valid factor for enrolled accounts and limits factor submissions to five per fifteen minutes. Both browser modes verify the prompt and code forwarding. PostgreSQL verifies native and web enforcement, recovery code reuse rejection, and the attempt limit. Schema 39 adds a five-minute, browser-bound social sign-in challenge. PostgreSQL verifies that the callback issues no session before MFA, rejects missing and invalid proof, accepts recovery once, and rejects challenge replay. Both web modes verify challenge rendering and cookie forwarding. Account settings support manual authenticator setup with password and CSRF verification, revoke other sessions on confirmation, and display recovery codes once. PostgreSQL and both web modes verify setup and confirmation. Recovery code replacement and authenticator removal require the password and a valid factor. PostgreSQL verifies that replacing codes invalidates the old set and removing MFA clears the factor and its recovery codes. Both browser modes verify the recovery controls.
- [x] P12-08 Complete coupons/promotions with eligibility/atomic redemption limits if retained; specify whether marketing subscriptions need opt-in/unsubscribe persistence. Schema 40 adds percentage promotions with optional listing scope, a minimum total, an active window, and global and per-customer limits. PostgreSQL verifies that two holds cannot take the same last slot, an expired hold releases it, and a submitted booking keeps its redemption. Checkout accepts a promotion code, displays savings, and carries the discounted total into the booking. PostgreSQL API acceptance verifies quote and hold totals, a last-slot conflict without leaking inventory, and submission of the winning hold. Administrators can create, enable, and disable promotions and view held and redeemed counts. PostgreSQL verifies permissions, duplicate rejection, usage, and audit records. Both web modes verify the administrator screen and submission. Account settings persist a default-off marketing choice and record actual opt-in and opt-out changes. A future marketing email program needs recipient eligibility from current consent and a durable unsubscribe path that updates the same consent record. Newsletter delivery remains outside this release.
- [ ] P12-09 Finish feature traceability dispositions for every declared-only capability: implemented with acceptance, deferred with user agreement, or removed as obsolete. The traceability ledger records current evidence for Phase 12. AI, SMS, crypto, white-label branding, and unnamed external platforms have individual scope decisions pending.

**Acceptance:** retained utilities make real bounded calls or clearly show unavailable state, inquiries persist/deliver, jobs publish/expire correctly, external auth/MFA paths pass failure tests, and no unimplemented feature is presented as working.

## Phase 13 — End-to-end acceptance, accessibility and performance

**Depends on:** all required feature phases; explicit dispositions for deferrals.

**Goal:** prove the integrated replacement across personas and failure modes.

- [x] P13-01 Run complete browser journeys for customer + all provider types + super admin, using isolated sessions and deterministic fixtures. Production Chrome now verifies isolated customer, guide, property owner, vehicle owner, and administrator sessions. Property and vehicle applicants submit through the browser and gain provider access after an administrator decision. Chrome verifies the tour journey from quote through hold, submission, guide acceptance, voucher, cancellation, and refund entitlement. Chrome also verifies that a property owner uploads a photo, creates and submits a listing, publishes after administrator approval, configures room nights, and accepts the resulting booking. The customer checks the voucher and cancels. The vehicle owner uploads a photo and private PDF, publishes after administrator approval, configures inventory, and accepts a rental. The administrator can open the credential and the customer cannot. The vehicle checkout also displays the listing insurance policy and driver licence requirement. The customer checks the voucher and cancels. The guide creates a tour listing, submits it for administrator approval, publishes it, schedules a departure, and accepts the resulting customer booking in Chrome.
- [ ] P13-02 Exercise all three service bookings through quote/hold/payment/cancellation/refund/completion/review with verified sandbox paths and ledger reconciliation. Production Chrome verifies customer offline payment evidence, provider receipt confirmation, cancellation, and an administrator-recorded full refund for property, vehicle, and tour bookings. Captured and refunded amounts reconcile to each saved quote. A second booking for each service verifies provider completion and publication of a customer review in Chrome, using elapsed timestamps in disposable PostgreSQL. PostgreSQL reconciles the quote, confirmed offline payment, single successful refund, external evidence, zero net, and absence of a platform settlement for all three services. Live Stripe sandbox acceptance remains open because local test credentials are absent.
- [ ] P13-03 Test mobile/responsive layouts, keyboard/focus/labels, dialog escape/focus return, reduced motion, readable contrast, validation announcements and loading/empty/error states. Shared skip link and focus transfer verified on five public routes in a 360px Chrome viewport. Sampled light and dark theme contrast and keyboard outlines verified. Contact and Date Search validation focus verified in Chrome. Operations and Reports tables passed keyboard scrolling at 320px. Account recovery SSR verified focused reset forms, actionable failure and success feedback, and a clear sign-in continuation. Chrome verified the promotions screen at 320px, including keyboard entry into the compact administration menu, no horizontal overflow, and focus on the server validation alert. Escape closes the compact administration disclosure and returns focus to its summary. The promotions screen showed no running animations with reduced motion enabled. Production Chrome also verified that an invalid report date range moves focus to its validation alert at 320px. The current replacement route audit found no modal dialogs.
- [ ] P13-04 Verify SSR/hydration/browser-only API usage, safe caching/private data isolation and frontend behavior when backend is unavailable. Development and production SSR now pass per-session isolation, outage response, and recovery checks. Production Chrome collected uncaught and hydration errors across authenticated listing, booking, finance, and review flows and found none. Account to Workspace to Bookings preserved the same document, and browser uploads succeeded. Routes outside these journeys remain unverified. A later combined acceptance run reported intermittent React production error 345 before the catalog workload started. The browser test now records the route, console source, and exception stack. Two production Chrome reruns passed without reproducing the error. Its cause remains unverified.
- [ ] P13-05 Run expected-scale concurrency/load scenarios for inventory, search, chat streams and jobs. Define target workload/latency budgets before measuring; optimize measured hot paths/indexes only. Local catalog passed 120 requests at concurrency 12 over 2,400 published properties, with p95 194.9 ms against a 500 ms budget. Local tour inventory passed 24 simultaneous holds from 12 buyers, with four accepted, twenty capacity conflicts, allocation returning to zero after cancellation, and p95 195.5 ms against a 2,000 ms budget. Chat invalidation reached all 24 member streams across two API replicas at p95 1,996.5 ms against a 4,000 ms budget. Both replicas denied an unrelated administrator. Two local workers drained 30 announcements with 15,000 eligible deliveries in 15.19 seconds against a 25-second budget. The cross-service run also verified two property holds across both nights at p95 130.8 ms and one vehicle hold at p95 128.3 ms from 24 attempts each. The same run rechecked tour at p95 168.1 ms. All allocations were released. Multi-conversation chat, other job workloads, and hosted scale remain open.
- [ ] P13-06 Perform focused permission/ownership/CSRF/session/upload/webhook/guest isolation tests and dependency/secret checks. The production HTTP acceptance suite with real Rust and disposable PostgreSQL verified that an unrelated signed-in customer receives 404 for booking and payment details through both the web and API routes. Cancellation returns 404 with the unrelated customer's valid session and token, and returns 403 when the booking owner submits a token from another session. The booking remains confirmed. After successful owner reads, production HTTP acceptance verified 401 and no-store for nine anonymous requests spanning booking, payment, voucher, React Router data responses, calendar export, and direct Rust booking and payment endpoints. Denials omit private fixture details and attachment headers. Gitleaks v8.30.0 reported zero matches in the current frontend tree after removing four credential values from the legacy setup guide. Its scan of all local frontend refs also flagged a historical Cloudinary API secret in `ecosystem.config.cjs` at `a6e26289`; credential status is unverified and rotation is required if it is still active. The backend history and current tree each reported four generic-key matches for synthetic booking idempotency identifiers in the finance test. The full frontend lockfile audit initially reported one critical advisory and nine moderate findings, all in development dependencies. Compatible lockfile updates reduced the Node 24 npm audit to zero reported vulnerabilities. Frontend CI now audits development and runtime dependencies together. RustSec snapshot `de4a3c7` confirms that the URL and XML parser upgrades resolved RUSTSEC-2026-0592, RUSTSEC-2026-0194, and RUSTSEC-2026-0195. Two medium lockfile findings remain for SQLite and RSA, which are absent from the selected PostgreSQL dependency graph. Three unmaintained-package warnings remain. All 27 PostgreSQL identity, catalog, and inventory tests passed with synthetic Stripe fixtures, as did the loopback signed S3 put/get test. The Node 24 production HTTP acceptance also passed after the frontend lockfile changes.
- [ ] P13-07 Test outbox recovery, worker restarts, dead letters, network/provider failures, retention/export and operational alerts. The real worker picks up due broadcast work after restart and preserves prior delivery on a subsequent restart. The booking notification suite covers delivery failure and automatic retry. The web operations journeys verify scheduled retries, due counts, and delivery as the queue drains. The mail outbox passes loopback tests for transient retry, stable delivery keys, terminal rejection, expiry, and suppression of superseded tokens. A disposable PostgreSQL regression also verifies that a closed provider connection schedules a retry, and that reaching the delivery deadline clears the full mail payload and keeps the row terminal on repeated worker sweeps. Operations acceptance separately verifies retry, rejection, expiration, and rolling-day aggregate counts. A forced broadcast database write failure also verifies that Operations progresses from Stale to Failed to Succeeded. The failed transaction preserves the last success timestamp and rolls back recipient delivery. The same worker completes the broadcast on retry and advances the timestamp. Production acceptance also verifies that the chat retention worker respects evidence holds and dry runs, clears expired evidence and removal reasons, and preserves the three corresponding audit actions in the administrator CSV with no-store caching. Other job and failure scenarios remain open.
- [ ] P13-08 Reconcile every retained feature ID to tested replacement or accepted deferral, and write user/operator/developer guides with known limitations. All 65 feature rows now record replacement evidence or outstanding scope. Final dispositions for unresolved provider, product and legacy retirement gates remain open. The web workflow guide now describes replica-shared request diagnostics and the worker retention window.

**Acceptance:** required suites pass with recorded commands and environment; no unresolved critical money/inventory/identity defect; feature traceability is complete; performance/accessibility results have explicit practical limits.

## Phase 14 — Deployment readiness and operational rehearsal

**Depends on:** Phase 13; selected target host/provider credentials.

**Goal:** deployable isolated services with tested recovery, before any user-authorized publication.

- [ ] P14-01 Create production backend/frontend container images and worker command, non-root runtime/config/secrets handling and pinned build inputs. Both image definitions and CI smoke steps are implemented. The native optimized/production-only artifacts passed the release rehearsal. The frontend image now builds and serves its status route as UID 1000, including when source files have restrictive permissions. The pinned backend and frontend images built on Linux. An isolated Compose rehearsal migrated schema 40 and verified trusted HTTPS, catalog, account verification, Secure cookies, twelve worker jobs, restart recovery, CSRF rejection and logout revocation. Runtime provider credentials and hosted staging remain open.
- [ ] P14-02 Configure TLS same-origin routing, secure cookies, request/upload limits, proxy headers and SSE timeouts/buffering. The local Caddy configuration passed trusted HTTPS, Secure cookies, canonical forwarded origin handling, and unbuffered chunk delivery. Hosted TLS and routing remain open.
- [ ] P14-03 Define safe database migrations, pre-deploy backups, compatibility/rollback strategy and staged release checks. The Rust repository has a PostgreSQL recovery runbook and operator CLI exercised against local schema 32.
- [ ] P14-04 Provision/configure staging database/storage/mail/payment sandbox and validate health/readiness/observability. An isolated production-config API refused missing mail credentials and queued verification mail with synthetic credentials on schema 18. Hosted staging and inbox acceptance remain open.
- [ ] P14-05 Rehearse database restore, media access, worker recovery, webhook reconciliation and failed rollout rollback in staging. Local database restore, transactional rollback on restore failure, API startup, and worker delivery after restart against restored data have passed. See [[28 - Phase 14 Recovery Rehearsal]].
- [ ] P14-06 Run smoke journeys against staging and confirm internal API/database endpoints and debug routes are not exposed.
- [ ] P14-07 Produce deployment/runbook/restore/on-call guidance and final known external credential/policy dependencies.

**Acceptance:** staging rehearsal works, restore is demonstrated, deploy fails on checks, frontend and backend run as separate services, and production publication is an explicit user decision at execution time. Do not infer a request to publish from approval of local planning.

## Phase 15 — Remove legacy implementation and finalize

**Depends on:** accepted replacement coverage and prior phase report; user instruction to proceed.

**Goal:** leave one clear implementation and preserve the reasoning/reference.

- [x] P15-01 Recorded pre-rewrite legacy baseline `818d3788f3baeeb5ccb8e23c792178a7897411d3`. The vault and tracked legacy assets remain available. See [[29 - Phase 15 Clean Checkout]].
- [ ] P15-02 Verify every legacy feature family has an accepted replacement/deferred/removed disposition and replacement route documentation.
- [ ] P15-03 Remove superseded root Remix backend/server helpers/Prisma/Mongo seeds/debug/test/experimental routes and redundant docs/configs/dependencies in a bounded reviewable change.
- [ ] P15-04 Promote or retain the new frontend directory according to the agreed repo layout, and update package scripts, CI, compose/proxy paths, READMEs and source links. No accidental backend imports/database access in frontend.
- [ ] P15-05 Verify no necessary media/content/license/reference artifacts are deleted; clean stale uploads/examples safely without touching unrelated user data.
- [ ] P15-06 Run fresh clone/start/build/migrate/test/smoke instructions for both apps. Validate no old dependency/config is required accidentally. Clean checkouts of the current split stack pass the local setup, build, migrations, and acceptance journeys. Repeat after legacy cleanup.
- [ ] P15-07 Update vault architecture/ledger/feature mapping with actual delivered code locations and an explicit remaining backlog.

**Acceptance:** only the accepted new app implementation runs, no dead legacy paths or secrets remain in active config, complete fresh setup works, all required checks pass, and user receives a final implementation/operations handoff.

## Definition of done for every feature task

A real backend operation and persisted state (where needed), explicit permission/ownership/validation behavior, a documented API contract, a usable frontend path, meaningful success/failure checks, and honest configured/unconfigured integration states. Reversible layout-only edits need lightweight visual verification rather than tests that merely mirror markup.

## Managing changes between phases

A phase report distinguishes completed, incomplete and intentionally deferred tasks. User changes are incorporated into the ledger and dependency map before work continues. Never silently delete a retained feature to make the phase pass. Never call a mock external response complete. If a phase needs more than one session, maintain task-level progress and continue that same phase when instructed.

Use [[12 - Phase Ledger and Handoff]] to resume. Record results and commit verified work, then proceed to the next independent task in the same session.
