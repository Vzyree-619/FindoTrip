---
project: FindoTrip
date: 2026-11-06
tags: [findotrip, planning, rewrite]
---

# Phase Ledger and Handoff

## Current state · 30 December 2026

Start with [[33 - Web Architecture and Delivery]], [[34 - Web Interface Guide]] and [[35 - Web Verification]]. [[09 - Implementation Plan]] has 107 of 135 tasks checked. Use its open IDs for planning. Production rollout remains a separate decision.

| Repository | GitHub branch and verified implementation | What changed |
| --- | --- | --- |
| FindoTrip | `revamp`, tracked by local `web-foundation`. Web through `a4ede9b` after `57ce29d`. | Public discovery split, metadata and asset budgets, workspace navigation, dashboard design, staff controls, finance, review queues, long histories and keyboard recovery. The web app is in `frontend/` and the client in `packages/api-client/`. |
| findotrip-backend | `main` through `8c246fd` after `edbdf8a`. | Overview and trips `be832cf`, provider paging `5b04cc2`, thumbnails `ace886b`, date rules `5fc7203`, schema 41 `575ac12`, moderation `0770adf` and `3db5e06`, scoped statements `2397b57`, traveler history `471c9d8` and recovery `384a12d`. |

**Submission reports**. Backend `a34b075` introduces schema 42. The platform and grouped views share decision rules. Staff can compare providers and approved providers can compare their own listings. Both offer date and service filters, waiting-only groups, 12-row paging, links to the oldest unanswered booking and protected page CSV. See [[34 - Web Interface Guide#Provider responses and listing performance]] and [[35 - Web Verification]].

**Provider editor**. Web `a4ede9b` follows the reporting baseline `57ce29d`. The listing index and editor now use separate routes. The editor has a live preview, room rows, a separate PDF picker and revision recovery. Public results reject private vehicle file references and review history. See [[34 - Web Interface Guide#Listing editor]] and [[35 - Web Verification#Provider drafts]] for the behavior and checks. Backend `edbdf8a` batches the catalog and both listing queues. These changes use schema 42 without a further migration.

**Audit history**. Backend `8c246fd` on schema 42 adds actor, action, timestamp and inclusive ID filters. Deploy this API before the web page that reads action groups and the observation time. The restricted CSV checks the current page again and returns 409 if the reviewed contents changed. See [[34 - Web Interface Guide#Audit history]] and [[35 - Web Verification#Administrator audit history]].

**Upgrade to 42**. The two regular indexes in schema 41 and the submission index in schema 42 can block writes. Schedule a pause, back up the database and media together, run the candidate `db migrate` and `db check`, then start matching API and worker before web. Follow the [release runbook](../../deploy/RUNBOOK.md). Never commit credentials or live user data.

**Next independent work**. Extend simultaneous chat and job evidence. Keep the HTML budget and responsive suite in the release path. Check operator controls against actual mechanisms. Use [[13 - Feature Traceability]] for legacy scope.

**External work**. Merchant terms, independently verified Stripe test capture and refund, email delivery, authorized social and geocoding clients, approved terms, physical device testing, hosted recovery and explicit legacy disposition remain open. Confirm revocation of the historical credential finding with the account owner.

## Authorization and architecture

The user approved a full rewrite using legacy features as reference, a separate Rust backend and React Router 7 framework-mode frontend, plus shared React Native-compatible JSON APIs. Legacy code remains until replacement coverage is accepted. A new Obsidian context vault lives here. Verified fast-forward pushes to the existing branches are authorized. Keep real secrets and local data outside the repository.

Complete each phase through implementation, verification, the Obsidian Context Wall update and local commits. Begin the next actionable phase immediately after verification. Record the next task, the commit IDs and any external blockers in the ledger so a later session can resume. External dependencies such as real Stripe sandbox credentials can remain open while independent work proceeds.

## Phase status

| Phase | Status |
|---|---|
| 0 | Complete: full legacy audit, context wall, detailed 128-task staged plan |
| 1–2 | Complete: separate source, installed tools, real runtime/contracts |
| 3 | Complete: identity and provider enrollment |
| 4 | Complete: catalog, review/publication, media and discovery |
| 5 | Complete: inventory, scheduling, pricing, quotes, calendars and date search |
| 6 | Complete: bookings, holds, expiry, cancellation entitlement and offline payment state |
| 7 | Implemented locally. Merchant rules and real Stripe test capture/refund are pending. |
| 8 | Complete. Customer workspace, reviews, privacy and preferences. |
| 9 | Complete. Private chat, live invalidation, offline retries and visitor support. |
| 10 | Ticket operations, business-hours SLAs, escalation automation, approvals, broadcasts and moderation have local evidence. See the task-level acceptance notes. |
| 11 | Account, listing and room workflows, booking queue and weekly calendar verified. Booking hold pause and duration verified. Reports, CSV export, worker health, audit history, and local request lookup verified. Remaining settings, metrics and diagnostics are open. |
| 12 | Calendar export, public information and discovery, careers, inquiries, weather and currency, OAuth enrollment and linking, MFA, and booking promotions have local acceptance. Live provider tests, remaining legal content, and declared integration decisions remain open in the implementation plan. |
| 13 | Both modes passed real-stack acceptance, browser journeys, keyboard and responsive scans, local concurrency and SSR recovery. External device, provider and workload coverage remain open. |
| 14 | Local non-root builds, HTTPS and schema 41 database recovery have evidence. Hosted staging, media, alert and merchant recovery still require the target environment. |
| 15 | Legacy baseline recorded. The separate projects build and pass local acceptance from clean clones. Feature disposition, legacy cleanup, and post-cleanup validation remain open. |

## Historical handoffs beginning with Phase 6

60 tests/journeys pass (41 Rust/backend, 19 frontend/shared). Schema version 5, compiled OpenAPI and both generated DTO copies agree. See [[21 - Phase 6 Booking Report]] and `Inventories/phase-6-checks.json`. Phase 6 records payments offline. Production mail, real cloud storage and native-device acceptance remain later gates.

Backend branch: `codex/backend-foundation`. Frontend/shared/vault branch: `codex/web-foundation`. The phase included historical partial checkpoint commits `6098b5c` and `f764b06`; the final implementation commits supersede those checkpoints. Final hashes are reported in chat and local Git history. No remote push occurred.

### Earlier phase instructions (historical)

Continue P11-04 with remaining typed settings, extend P11-05 and P11-06 metrics, and continue P11-07 with shared observability and any audit sources needed beyond account, listing, and setting changes. [[26 - Phase 11 Administration Handoff]] describes the current administration scope. P10-05 through P10-09 remain open. [[25 - Phase 10 Support Handoff]] records the verified ticket model, note isolation and remaining operations work.

Follow the sandbox checklist in [[22 - Phase 7 Finance Report]] and the Rust finance contract. Once test credentials are configured, prove a real PKR Checkout capture and refund, compare Stripe IDs and amounts to the app ledger, and update the evidence and task status. The provider balances and payouts remain sandbox records. JazzCash requires merchant documentation and credentials.

Final Phase 5 backend commit: `60bed86c64bd9b3d21d2742b494c45862eebc684`. The frontend commit contains this ledger and can be read with `git log -1` (self-referential hash omitted).

Final Phase 6 backend commit: `a86f7f6679e5bfb65771f7d9e26b80822bfc6441`. The current frontend commit contains this ledger.

Phase 7 implementation commit in Rust: `10010b53b02bd7773bd2efb559c9631f92fd441f`. Both local checkouts contain the verified payment and finance code. The real sandbox gate is open.

Phase 8 backend commit `b7dec22b6f0c984c446654406c0b9e5b886cc928`. The workspace, review, preference and privacy changes passed 63 local tests and journeys.

Phase 9 backend commit `1c5592424a4ae5cd7d30d43bdaee0aa428d90e3d`. The frontend includes generated contracts, messaging and the updated Context Wall. The previous frontend handoff `9155e10` was pushed to GitHub.

Phase 10 ticket backend commit `22701f4f65bb78852965a5025734e423f5e93a7d`. The combined regression run passed 65 checks and journeys.

Phase 10 template/document backend commit `566c3b6d70c38f139b84585106e5a22bf34131c4`. Schema 10 and both web journeys passed.

Phase 10 broadcast backend commit `dbcea32a6c338ec97b5c4e8a801149f49d0904fb`. Schema 11 and 66 local checks passed.

Phase 11 account and booking queue backend commit `3666282fe0a5b290c23844e05f05af0619a20e13`. Schema 11 and 67 local checks passed.

Phase 11 listing moderation backend commit `0ad718464715b15d4ca416854fdcedd9ce4ac6d5`. Booking calendar and schema 12 verified with the 67-check local suite.

Phase 11 room administration backend commit `cd53557f7b9eca60069ac2c46b7c18c69e1f6733`. P11-02 verified with the 67-check local suite on schema 12.

Phase 11 booking pause backend commit `07644ee6a2e67fe75568a5bc13f4b954ad7ee07f`. Schema 13 and 67 local checks passed. P11-04 remains open for other typed settings.

Phase 11 reporting backend commit `903e74b476d11a9a5a1a334bfc06595f773adf5f`. Schema 13 and all 67 local checks passed. P11-05 and P11-06 remain open for additional metrics and exports.

Phase 11 worker health backend commit `e6c9a3914ab46c5e4875e055774f5c3c914a8790`. CSV export and worker health passed all 67 local checks on schema 14.

Phase 11 audit history backend commit `9902bdab2df17980a6fcece2d5a2ce6fb0effba9`. Schema 14 and all 67 local checks passed.

Phase 11 request diagnostics backend commit `e85334a4cf6e6595c4b4e07a6e80ee6468d9295e`. Schema 14 and all 67 local checks passed.

Phase 11 provider response reporting backend commit `821e2e0ad8f96116a89b6a2065032e73a661b978`. Schema 14 and all 67 local checks passed.

Phase 11 booked capacity backend commit `f6545620ffed8b570b9ad032d66aac0f498391a2`. Room nights and shared tour seats verified with 67 local checks on schema 14.

Phase 11 support reply target backend commit `15acba49b1ccbddb7c7c2d5f846acbb8ce8dc9c1`. All 67 local checks passed on schema 14.

Phase 12 booking calendar export uses the existing Rust booking endpoint at schema 14. See [[27 - Phase 12 Content and Utilities Handoff]] for the feature, coverage, and remaining scope.

Phase 12 careers backend commit `a0a4ad0`. The local schema reached 15 and all 67 checks passed. See [[27 - Phase 12 Content and Utilities Handoff]]. Persisted inquiries and staff triage remain open.

Phase 12 inquiry queue backend commit `f9bf4c7`. Schema 16 and all 67 local checks passed. External inquiry delivery remains open.

Phase 13 session isolation and upstream recovery passed in both frontend modes. The frontend suite passed 24 tests and journeys. See [[11 - Validation and Acceptance]].

Phase 14 recovery rehearsal backend commit `789722bbc367d05803633a9a220b8f158f050a94`. The restore ran against disposable local databases on schema 16 and a fresh Rust API. See [[28 - Phase 14 Recovery Rehearsal]]. Run the remaining hosted checks when staging is available and continue independent work from the implementation plan. Keep the Phase 7 gateway gate open until a real sandbox capture and refund are reconciled.

Local worker recovery commit `f3254ab6f92993fdddd3fa062f7ba4089b54d14c`. The recovery rehearsal and the development and production journeys also passed from clean clones. [[29 - Phase 15 Clean Checkout]] records the exact setup and the remaining exit gates.

Phase 11 booking hold duration backend commit `8c513047dc2b7a29c3598823c1141680eadf26b1`. Schema 17 passed all 47 Rust tests and 24 frontend tests and journeys. The schema 16 upgrade and schema 17 recovery and worker restart rehearsals passed on disposable databases. See [[26 - Phase 11 Administration Handoff]]. The running preview database was outside the rehearsal. Phase 7 still needs independent sandbox evidence.

The local preview now runs schema 17. A pre-migration PostgreSQL archive is in the backend's ignored `.local-data/` directory. The API and worker were restarted with the existing development configuration. Direct API and web proxy readiness reported schema 17, the catalog returned 200, and all five worker jobs recorded fresh successful ticks. Backend runbook commit `ada9969` records the procedure. Hosted staging and gateway acceptance remain open.

Phase 11 operations and Phase 13 retry visibility backend commit `0290e7c6133ddc9e6b62469b6b9650c2f8d12cf0`. The live development preview uses the new API on schema 17. Development and production web acceptance and the Rust failure-and-retry check passed. See [[26 - Phase 11 Administration Handoff]]. Hosted queue alerting and Phase 7 real payment acceptance remain open.

Phase 11 announcement queue and Phase 13 stale worker recovery backend commit `a7d7de505c9162077534f5ce8c1291ab9bff1b27`. All 47 Rust tests and 24 web tests and journeys passed. The local preview was restarted on schema 17. See [[26 - Phase 11 Administration Handoff]] for metrics and [[11 - Validation and Acceptance]] for verification. Hosted alerting and Phase 7 real payment acceptance remain open.

Account recovery follow-up backend commit `04281a67e1e35ea578c323d90718a96e015a8ea8`. The local preview is running the restart with schema 17. The reset page is now separate from verification, accepts a pasted token, and links back to sign-in after success. Browser reset requests and submissions enforce the configured Origin. See [[17 - Phase 3 Identity Report]]. Production email delivery and real Stripe sandbox acceptance remain open.

Phase 12 inquiry triage and Phase 11 audit backend commit `57adbc5a208573443fc7538ffbb28840e288d3d9`. Both web modes verified the 20/21-row pagination boundary, filter isolation, and close/reopen audit projection. The Rust suite passed 47 tests. The local preview runs the updated API on schema 17. See [[27 - Phase 12 Content and Utilities Handoff]]. External inquiry delivery and Phase 7 sandbox evidence remain open.

Inquiry audit outcome and actor backend commit `31598da0d8797701c0ced0453123f6f285d08672`. Development and production acceptance verify close and reopen labels, current actor display name, and repeat submission without a duplicate event. The local preview is on schema 17. See [[26 - Phase 11 Administration Handoff]] and [[27 - Phase 12 Content and Utilities Handoff]].

Account email and inquiry alerts backend commit `8af6bbc271fc336895e2d516a873ef0f1b7711a8`. The batch advanced identity delivery, Phase 12 inquiry alerts, Phase 13 retry acceptance, and Phase 14 startup and recovery. All 48 Rust tests and 24 web tests and journeys passed. The local preview was migrated to schema 18 and uses the development mailbox. See [[30 - Mail Delivery and Recovery]]. The next deployment tasks include packaging and staged routing. A verified sender and authorized inboxes are still needed for external mail acceptance. Phase 7 stays open pending a real sandbox capture and refund.

Phase 14 deployment packaging backend commit `7ba4c526d12bc7310590fd6996e65d82d8c28885`. Both repository image definitions, CI smoke steps, and the local Compose rehearsal are ready for a Docker runner. The optimized native Rust, production-only Node and Caddy rehearsal passed TLS sign-in, Secure cookies, SSE transport and worker startup on schema 18. See [[31 - Deployment Packaging and TLS]]. Run the Compose stack on a Docker host next, while keeping external mail and Phase 7 sandbox gates open.

Mail operations outcome reporting backend commit `a33f27d`. The schema-18 API now distinguishes pending, due, retrying, accepted, rejected, and expired mail in aggregate, preserving the earlier combined failure field. See [[30 - Mail Delivery and Recovery]]. The local preview uses the updated API. Provider delivery and hosted acceptance remain open.

Deployment rehearsal follow-up adds explicit shutdown budgets and a session-persistence check after API, worker and web restarts. See [[31 - Deployment Packaging and TLS]]. The script passed its local simulation. The full Compose run needs a Docker host.

The deployment smoke script now verifies fresh worker execution after restart using a database checkpoint. Simulated complete and incomplete worker recovery paths passed their expected assertions and cleanup. Resume with the Docker-host rehearsal or independent feature work from the implementation plan.

Scheduled continuation added logout revocation to the deployment rehearsal after restart. The retained cookie must return 401. The simulated check rejects a retained session that still returns 200. Docker execution, external mail acceptance, and Phase 7 sandbox capture/refund remain open.

Scheduled continuation added an invalid-CSRF logout check to the HTTPS deployment rehearsal. It requires rejection and continued authentication before the valid logout revokes the session. Local simulations passed. Docker runtime and Phase 7 real sandbox acceptance remain open.

Scheduled continuation tightened deployment smoke checks for stale schema images, PostgreSQL errors, and private temporary session files. Local assertions passed. Actual Docker execution and Phase 7 real sandbox capture/refund remain open.

Scheduled continuation checked npm production dependencies with zero known advisories and added the high/critical advisory gate to frontend CI. The schema-18 preview reported ready. P13-06 remains open for broader dependency and security acceptance. Docker execution and Phase 7 sandbox verification remain open.

The scheduled Rust advisory review attempted to install cargo-audit 0.23.0. Registry downloads failed with broken-pipe and transfer-timeout errors, including a retry with HTTP multiplexing disabled. The install was stopped. P13-06 Rust dependency advisory acceptance remains unverified. Resume installation when registry access succeeds. Both application worktrees were clean before this handoff update, and the schema-18 preview reported ready.

The scheduled documentation batch added [[32 - Web Workflow Guide]] for traveler, provider and staff workflows and troubleshooting. Route references were checked against the replacement route configuration. Feature traceability and full browser acceptance remain open. The schema-18 preview reported ready. Docker execution, Rust advisory download, and Phase 7 sandbox acceptance remain external dependencies.

Scheduled continuation reconciled the Context Wall’s obsolete stop-after-phase instruction with the user’s standing authorization to continue. Historical Phase 3/4 checkpoints no longer instruct a future session to stop. The Rust advisory tool installation was retried with bounded network timeouts; the registry again timed out downloading the `gix` index entry. No dependency changes or clean Rust advisory claim were made. Phase 7 independent sandbox acceptance remains open.

26 November continuation: the 20 frontend unit tests passed. The ordinary locked Rust suite passed (20 tests); its 28 PostgreSQL-dependent cases remain explicitly ignored by this command and were not rerun. Both application worktrees were clean before this record. The web preview on port 5174 is currently not listening, so prior readiness evidence must not be treated as a current running-service check. No new phase acceptance or backend feature completion is claimed. Resume independent implementation from the open plan tasks; retain Phase 7 sandbox acceptance.

27 November continuation added shared browser response headers to production Express and the development Vite middleware, with SSR regression assertions in both proxy modes. Both proxy journeys, type checking, lint and production build passed. See [[11 - Validation and Acceptance]]. No Rust API change was needed; the backend worktree remains clean. Phase 7 independent sandbox acceptance remains open. Continue the open implementation tasks without treating this bounded hardening change as a completed phase.

28 November continuation advanced P10-08 support queue triage: combined category/priority/state filters, staff-only mine/unassigned filters, preserved pagination queries, regenerated contracts and web controls. The PostgreSQL ticket test including 51-row filtered pagination and both full development/production web journeys passed. Frontend type/lint/format/contract/build/unit checks and Rust Clippy passed. See [[25 - Phase 10 Support Handoff]]. Resume P10-05 versioned SLA and bounded automation, or another independent open task. P10 is not complete and Phase 7 real sandbox acceptance remains open.

P10-05 advances with schema 19 first-response SLA tracking. New tickets retain
the effective policy version and deadline across policy changes. The business
clock uses Pakistan weekdays and the published daily support window. A policy
must be published explicitly. Continue P10-05 with the staff workflow and
bounded automation rule schema, dry run, execution logs, retries and loop
prevention.

Staff ticket detail now shows the first-response status, policy version, due
time and first public staff reply in Pakistan time. The staff response contract
carries these fields. The requester contract is unchanged. Bounded automation
remains open.
The migration chain and SLA regression passed on disposable PostgreSQL 18.
Frontend type generation, type checking, 20 unit tests, production build and
both proxy modes passed from a temporary executable copy.

Schema 20 adds the bounded P10-05 first-response escalation rule. A published
enabled rule raises overdue unanswered normal-priority tickets to high. The
database dry run previews at most 50 candidates. Worker changes and execution
records commit together, and a ticket can only be automatically escalated once.
A database operator publishes or disables rules. No rule is enabled by default.
See the backend ticket contract for the operational workflow.
PostgreSQL 18 passed the migration chain, dry run, rollback/retry and repeat
prevention assertions. The real worker escalated a disposable ticket, recorded
its rule version and reported a healthy tick. The locked Rust suite passed.
The next open support work is P10-06 moderation and appeals.

Schema 21 advances P10-06 through P10-09 with conversation-scoped pauses,
private peer-message reports, a paginated administrator moderation queue,
escalation, violation decisions and reviewer history. The audit page can
search moderation actions by report ID and export filtered page metadata as
CSV. Existing account suspension remains available through account
administration. Account sanctions with appeal access, evidence retention and
the remaining moderation coverage are still open.
Staff ticket detail also shows the actual SLA automation execution time and
rule version next to its first-response deadline.
The development and production web journeys passed against disposable
PostgreSQL 18. They cover pause/resume, report privacy and duplicate
submissions, immutable report evidence after edits, decision transitions,
audit search and restricted CSV export. New booking review hide/restore
decisions also feed the moderation audit category.

Schema 22 advances P10-06 with time-limited suspension, audited worker expiry,
and bans with no scheduled expiry. Admins reauthenticate to ban or lift a ban.
Session revocation remains in force after restoration, and the account status
filter includes banned accounts. The next moderation dependency is an appeal
flow that safely authenticates a suspended or banned account holder.
Both web acceptance modes passed on PostgreSQL 18, including the worker
restoring a timed suspension and preserving session revocation. Targeted Rust
account tests passed for bounds, administrator reauthentication, ban filtering,
and valid state transitions.

Schema 23 adds one appeal for each suspension or ban and a credential-scoped
submission and status page that issues no sessions. Administrators find
pending appeals in Accounts. Approval atomically restores access only for
the current restriction, and a decline leaves it in force. Both decisions
require administrator reauthentication and retain the reason and reviewer.
The targeted PostgreSQL test verifies that an appeal tied to a suspension
cannot lift a subsequent ban. It also verifies that declining the ban appeal
preserves the restriction and returns the decision reason to the appellant.
The next open moderation slice is applying confirmed message decisions and
defining configurable evidence retention.
Both web acceptance modes passed on PostgreSQL 18, including password
verification, duplicate submission, staff review, restoration and status
retrieval. Frontend checks, both proxy modes and Rust Clippy also passed.

P10-07 now applies confirmed message decisions. A moderator can remove the
current revision from the conversation after a report is substantiated.
Edits invalidate a stale removal form, and the action preserves the evidence
snapshot and writes an actor-linked audit event. No schema change is required.
Both web acceptance modes passed with real PostgreSQL, including stale
revision rejection, removal, replay rejection, and exactly one audit event.

Schema 24 adds configurable chat-report evidence expiry, an evidence hold
and a bounded preview. The worker redacts finalized report text and review
reasons while preserving decisions, actors, timestamps and audit actions.
The policy is unset by default. Broader review and listing retention rules
remain open.
Both web modes passed on PostgreSQL 18, with dry run, evidence hold, worker
redaction, replay safety and retained decision metadata verified.

Schema 25 lets administrators dismiss review reports without hiding the
review. Hiding a review substantiates its pending reports. The moderation
panel shows unresolved reports first and keeps hidden reviews available for
restoration. Dismissals appear in the shared moderation audit.
Both web modes and the PostgreSQL review workflow passed. The latter verifies
administrator-only dismissal, unchanged public visibility, no duplicate
decision, and restoration after reports close.

Schema 26 adds booking-review evidence expiry under a separate opt-in policy.
Open reports and held cases protect their moderation evidence. The preview
returns eligible IDs, and the worker preserves decision, actor and public
review data when it clears finalized reasons. Listing evidence retention
remains separate.
The PostgreSQL review test passed for no policy, holds, unresolved reports,
locked cases, dry runs, redaction and unchanged public review and audit
metadata. Both web acceptance modes verified healthy worker registration.

Schema 27 adds separately configured listing moderation reason expiry. It
preserves the latest actionable decision and all decision metadata. Listing
holds and concurrent edits prevent redaction, and operators can preview the
next batch. The policy is unset by default.
The PostgreSQL catalog test passed for the default-disabled policy, holds,
locked listings, dry run, redaction and preservation of the latest decision.
Both web acceptance modes verified the worker job on schema 27.

P10-08 adds the staff support-automation dashboard. Administrators can publish
and schedule SLA policy or escalation rule versions with an audit reason,
preview eligible tickets without changing them, and inspect recent escalation
executions. P10-07 retention covers chat, review and historical listing
moderation reasons under independent, optional policies.
Phase 10 passed local acceptance. Both web modes verified role checks,
policy publication, immutable scheduled versions, dry-run preview, real
worker escalation and its execution record. The PostgreSQL inventory
suite passed all 12 tests, including ticket privacy, moderation, appeals,
broadcast targeting and audit. The separate SLA SQL regression and a direct
suspended-user support-write check passed. Continue with P11-04 typed
operational settings.

Schema 28 advances P11-04 with independent, revision-checked registration
and listing-submission maintenance gates. The API enforces both gates
transactionally, and new pauses and resumes appear in the settings audit.
The administrator page shows the current states and records change reasons.
Other platform settings remain open.
Both web modes passed on PostgreSQL 18. They verified separate gates,
invalid combined updates, stale revisions, blocked registration without
account creation, blocked listing resubmission, and successful resumption.
The existing account moderation test and Rust Clippy passed.

Phase 11 now exposes read-only runtime indicators for Stripe test checkout,
account email delivery and object storage in Platform Settings. This uses
the running services and returns no credentials or service addresses. Reports
and CSV now include first-response SLA outcomes grouped by the policy
version pinned to each ticket, with separate counts for tickets without a
policy. Historical reports use the period cutoff for replies and resolution.
Both web modes passed on PostgreSQL 18, including the HTML and CSV output.
The historical fixture passed for boundary replies, reopening, separate
policy versions and tickets without a policy. Rust Clippy passed. No
migration is required for these additions.

Schema 29 advances P11-04 with administrator-only, revisioned verification
and password-reset email templates. Editable subject and plain-text
instructions leave the generated token, origin and expiry instructions in
place. New messages use the saved template for either delivery path.
Both web modes passed against PostgreSQL 18, including template permissions,
invalid and stale updates, and usable verification and reset messages. A
local delivery-provider fixture received the configured subject and text
and verified that retry kept the same payload.

Schema 30 adds the revision-checked inquiry alert preference and its audit
trail. Pausing it suppresses alerts for new inquiries with a configured
recipient, while the staff queue and delivery of existing alerts continue.
The dashboard exposes recipient configuration state without the address.
Both web modes passed on PostgreSQL 18 for settings and audit. The loopback
mail fixture verified queued alerts still delivered while paused, new
inquiries were stored without email, retries did not generate alerts after
resumption, and a new inquiry queued normally after resumption. Next under
P11-04 is the existing sign-in session ceiling as a typed security control.

Schema 31 adds a revision-checked active session limit. A new sign-in
enforces the configured cap across web and mobile, preserving the new
session and then the newest remaining sessions. Existing sessions are
left alone until sign-in, and expired sessions do not count. The default
remains 20.
Both web modes passed on PostgreSQL 18, including stale and out-of-bounds
settings, cross-client pruning, refresh rejection after revocation, and
concurrent sign-ins at a limit of one. All eight PostgreSQL identity tests,
the SLA report regression, and Rust Clippy passed.

P11-05 and P11-06 now include hold-to-submission and submission-to-confirmation
conversion, plus post-confirmation cancellation rates. The report and CSV
use the hold cohort and observe events before the report cutoff. The booking
lifecycle fixture verified six cancellations of which three followed
confirmation. No schema change is required.
Both web modes verified the report API and CSV on PostgreSQL 18. Contract
generation, type checking, lint, frontend unit tests and Rust Clippy passed.

Schema 32 advances P11-07 with PostgreSQL-backed request lookup across API
replicas. It stores only redacted failure metadata and bounds writes so a
database failure does not delay error responses beyond the write timeout.
The admin lookup excludes records older than 24 hours, and the worker
prunes expired records in bounded batches.
Both web modes on PostgreSQL 18 verified cross-replica lookup, administrator
access checks, redaction, expiration, and worker pruning. The frontend
contract, type check, lint, production build, and all 20 unit tests passed.
Rust formatting and Clippy passed. Backend commit `600c171`.

P11-07 and P14-03 now have an operator CLI for PostgreSQL backup, archive
inspection, and transactional restore. A local PostgreSQL 18 schema 32
rehearsal verified private archive permissions, overwrite prevention,
rollback on a conflicting target, data and migration history, API readiness,
and exactly-once announcement delivery after worker restart. Backend commit
`2883da6`. Hosted access, role grants, media recovery, and network controls
still require evidence from the target environment.

P11-05 schema 33 records room-night and shared-tour capacity as revisions
from the migration baseline onward. Current utilization uses the same
eligibility and service-time rules through the canonical capacity view.
A PostgreSQL 18 upgrade fixture verified existing room capacity, timezone
changes, archival, and deletion. Both web modes verified shared-tour
capacity edits, blocks, deactivation, and archival. Frontend contracts,
type checking, lint, build, and 20 unit tests passed. Rust formatting and
Clippy passed. Backend commit `4f3ab22`. Historical utilization queries
and physical attendance remain open.

P11-05 and P11-06 now report historical booked utilization in the admin
API, SSR reports, and aggregate CSV. Historical ranges start at the
recorded capacity baseline and end no later than the report snapshot.
The totals use capacity revisions and booking events at service start.
Both web modes on PostgreSQL 18 schema 34 verified coverage clipping,
room capacity, the effect of departure rescheduling and archival, and
bookings later cancelled. OpenAPI and generated types, type checking,
lint, production build, all 20 unit tests, and Rust Clippy passed.
Backend commit `ab7cb43`. Physical attendance and hosted query-volume
validation remain open.

P11-05 and P11-06 now show completed and no-show outcomes for historically
booked room nights and shared seats in the API, reports, and CSV. Outcomes
use the latest booking event at the report snapshot. These are whole
booking allocations. Individual guest check-ins remain open.
Both web modes on PostgreSQL 18 verified cancellation stays unclassified
and that recorded completion and no-show outcomes are reported. Contract,
type check, lint, build, 20 frontend tests, and Rust Clippy passed. Backend
commit `1d70670`. No schema change is required.

P11-06 historical utilization now uses separate indexed lookups for
room nights and shared departures. A reproducible PostgreSQL 18
rehearsal checked exact seven- and 93-day totals against 550,800
capacity revisions and 39,600 bookings. The 93-day query took about
1.6 seconds locally, down from 10.3 seconds in the same setup.
Both web acceptance modes, frontend checks, and Rust Clippy passed.
Backend commit `1751678`. Hosted timing and query-plan checks remain open.

P11-08 now has shared administration navigation across the dashboard,
accounts, bookings, listing review, finance, reports, settings, operations,
and associated administration screens. The active destination uses
aria-current. The admin landing page distinguishes anonymous requests
from signed-in users without administrator access. Finance takes its
administrator view from the backend statement. Device viewport review
remains open.
Both PostgreSQL-backed web modes verified the landing-page state, denied
navigation, and administrator finance. Contract, type check, lint, build,
and 20 frontend unit tests passed.

P11-08 viewport verification is complete locally. The administration menu
starts collapsed below 640 pixels and shows all groups on wider screens.
Production Chromium covered 12 administrator routes at widths of 320,
390, 768, and 1280 pixels. The checks verified page width, the desktop
active link, and keyboard operation of the compact menu. Report and booking
calendar screenshots were reviewed at 320 pixels.
Contract, type check, lint, build, and 20 frontend unit tests passed.
The full development acceptance suite passed. The full production suite
passed on an isolated retry after a transient cross-replica request lookup
returned 404 in the first run.

P11-07 now retries failed or timed-out diagnostic writes in the background.
The API keeps its 100 ms foreground deadline and caps concurrent retry
tasks per replica. PostgreSQL acceptance forces the first write to exceed
that deadline and fail, then checks that a second API process can retrieve
the diagnostic after recovery. Backend commit `a973d9c`. The retry queue
is process-local and needs no migration.
Both PostgreSQL-backed web modes, frontend checks, and Rust Clippy passed.

P11-09 acceptance now verifies that configured Stripe, email, and inquiry
alert integrations return status flags without exposing synthetic runtime
values. Audit CSV requests require administrator access and denied responses
carry no download header. Both PostgreSQL-backed web modes and the frontend
checks passed. Broader metric reconciliation remains open.

P11-09 now reconciles Stripe capture, dated and undated refunds, net
collection, and the exclusive refund cutoff against an isolated ledger
fixture. The fixture also verifies the exact provider decision time and
elapsed support reply totals, including replies at the target and after
it. Both PostgreSQL-backed web modes and frontend checks passed. The
Stripe evidence here is synthetic ledger data. Live sandbox evidence
remains tracked separately in Phase 7.

P11-09 now verifies all versioned business-hours SLA outcomes in the admin
API and CSV. The fixture checks a reply exactly at its deadline, a late
reply, overdue and reopened tickets, a reply at the exclusive report
cutoff, and resolution without a reply. Both PostgreSQL-backed web modes
and frontend checks passed.

P11-09 now reconciles a mixed booking cohort against the admin API and
CSV. The fixture covers abandoned holds, cancellation before and after
confirmation, and events at the exclusive cutoff. It checks exact counts
and all three conversion rates. Both PostgreSQL-backed web modes and
frontend checks passed.
