---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, planning, rewrite]
---

# Validation and Acceptance

> Current web release evidence, lab measurements and reproduction commands are in [[35 - Web Verification]]. Use [[34 - Web Interface Guide]] to check the intended interaction on each screen. Earlier results below describe the revision tested at the time.

## Baseline and evidence

Legacy `tests/` contains auth, booking, search, chat, notification, review, API, admin, dashboard, analytics, media and integration-named files. `tests/setup.ts` globally mocks Prisma and Remix; inspected tests often set mocked Prisma return values and assert those same values without calling the actual route/domain service. These are useful scenario prompts, not proof that a real application works.

Baseline commands could not execute because dependencies were absent: `npm run typecheck` → `tsc: command not found`; `npm run test:run` → `vitest: command not found`. No passing baseline is asserted. CI currently allows test failure. The replacement must establish its own meaningful verification.

## Test layers

| Layer | Purpose | Examples |
|---|---|---|
| Pure domain | Deterministic business rules | Quote precedence/rounding, transitions, cancellation policy |
| Database integration | Real constraints/transactions | Last room race, unique idempotency, payout reservation |
| HTTP integration | Actual handler/extractor/DTO behavior | Auth, CSRF, ownership, pagination, error status |
| Adapter tests | Correct external boundary | Webhook signatures, stored bytes, mail sandbox |
| Browser journeys | Frontend/backend interaction | All personas, SSR session, checkout, chat reconnect |
| Operational rehearsal | Recovery/deployment | Worker retry, database restore, SSE proxy, readiness |

Tests need not target every line or mirror implementation internals. Prioritize invariants and cross-system behavior. Use isolated databases/fixtures and test identities. Never run destructive test setup against a shared/prod database.

## Mandatory acceptance scenarios

### Identity and permission

- Customer cannot approve a provider/listing or call any admin finance endpoint.
- Provider A cannot change Provider B's rooms, prices, bookings, media, reviews, conversations or support attachments.
- Inactive/suspended users lose mutation capability and session policies apply consistently.
- Reset token expires and can be used exactly once, including concurrent submissions.
- Login/logout/session rotation work through browser and Remix SSR; CSRF/forged origin is rejected.
- OAuth subject linking does not grant access by matching an unverified supplied email.
- API/events/logs never return password hashes, tokens, bank secrets or internal notes to unauthorized audiences.

### Inventory and pricing

- Two requests for the final room night cannot both succeed.
- Multi-night booking fails atomically if one night is unavailable; released holds do not double-increment capacity.
- Multiple rooms consume requested units, not just booking count; guest capacity is independently validated.
- Back-to-back half-open stay/vehicle intervals obey defined buffer semantics.
- Shared tour seats sum participants; private departure is exclusive; guide scheduling rule holds.
- Seasonal/event price from another property cannot affect this room; tied rules resolve consistently.
- Modified client totals/fees are ignored/rejected; expired quotes cannot create bookings at stale price.
- Currency rounding and fee/tax/discount order match published fixtures.

### Booking and finance

- Retried booking/payment requests with same key create one result; mismatched key payload conflicts.
- Browser visiting payment-return or confirmation does not mark anything paid.
- Invalid signature/wrong amount/wrong currency/duplicate webhook cannot capture/credit twice.
- Out-of-order or delayed webhook is reconciled, including capture after hold expiry.
- Cancellation releases capacity once; partial/full refunds reconcile to captured funds.
- Offline due/payment-recorded states do not masquerade as online capture.
- Concurrent payout requests cannot spend the same payable balance.
- Financial report totals reconcile to ledger by currency; provider net is not confused with platform commission.

### Reviews/media/personal settings

- Only eligible own booking can produce a review for the matching listing; concurrency cannot duplicate it.
- Provider reply only affects own service; moderation state updates public averages consistently.
- Uploaded object actually exists; wrong owner/type/size/private access fails; incomplete uploads are cleaned up.
- Preferences survive reload/relogin; export/deactivation follows reauthentication and retention rules.

### Messaging/support

- Membership is checked on history, send, edit, delete, read, search, events and downloads.
- Scoped guest session cannot impersonate an existing user or access unrelated guest conversations.
- Multiple tabs/reconnect/offline retries do not duplicate messages or regress read position.
- Server restart preserves messages and supports defined catch-up; disconnect cleans resources.
- Internal ticket notes never leak through public DTOs/events/exports.
- Broadcast recipient targeting is exact; scheduled automation retries do not duplicate actions or loop.

### Public experience and operations

- Hidden/unapproved listings are absent from catalog and details for unauthorized users.
- Search filters/pagination yield stable results and honest totals; empty/backend-failed states do not show invented listings.
- Exchange/weather responses expose freshness/unavailable state.
- Inquiries persist and delivery status is honest; job publication/expiry works.
- Both apps build independently; backend unavailable gives useful frontend error; SSR never accesses unguarded browser APIs.
- Worker failure does not roll back an already committed booking in the client response; retries are visible.
- Production config forbids demo payment adapters and seed/debug HTTP routes.

## Expected check commands after setup

Backend: `cargo fmt --check`, `cargo clippy --all-targets --all-features -- -D warnings`, `cargo test` plus database/adapter suites, SQLx migrations/offline metadata validation and OpenAPI generation. Frontend: package-manager lint/typecheck/test/build commands defined by its new package; browser E2E command established during Phase 2 verification.

These are future acceptance commands, not commands already passed. Record exact flags/environment when established. Load tests need a defined workload/budget before pass/fail claims; accessibility needs actual keyboard/screen verification, not only component naming.

## Phase report template

```text
Phase N — Complete / In progress / Incomplete
Goal and delivered behavior:
Completed task IDs and feature IDs:
Files/apps changed:
Database migrations and API contract revision:
Checks run, results, environment:
Manual/browser acceptance evidence:
Unresolved issues or explicitly agreed deferrals:
Decisions made and next-phase dependencies:
Proposed next phase:
Status: waiting for user instruction before next phase
```

Do not mark a phase complete while required tasks are silently replaced by stubs. A bounded adapter-dependent task can remain blocked while unaffected tasks progress; phase status remains honest.

## Booking calendar export regression

The development and production web acceptance journeys verify anonymous and held-booking denial, an authorized download, UTC booking times, UTF-8 folding and text escaping, and denial after cancellation. The journeys use isolated PostgreSQL databases. See [[27 - Phase 12 Content and Utilities Handoff]].

## Phase 13 keyboard navigation

Headless Chrome at a 360px mobile viewport verified the first Tab reaches the visible skip link, Enter focuses the main landmark, and the next Tab enters the main content. Home, Weather, Currency, Privacy, and Contact passed without horizontal overflow. Development and production acceptance checks cover the focusable main landmark on the public information and travel routes. This is a focused keyboard check. Assistive technology, contrast, and authenticated flows remain open.

## Phase 13 theme contrast

Shared page surfaces, warning and success notices, input boundaries, placeholders, and keyboard outlines now use light and dark colors. Chrome checked computed color pairs on Home, Status, Contact, and Weather. Sampled text pairs met 4.5:1 and sampled form boundaries met 3:1. A separate keyboard check verified that focused inputs apply the intended solid outlines in each theme. See [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Full accessibility conformance and assistive technology testing remain open.

## Phase 13 form feedback

Account, Contact, and Date Search focus their submission feedback. Date Search shows an error without an empty result count when validation fails. Headless Chrome submitted invalid forms on Contact and Date Search and verified that the active element became the corresponding alert. Manual screen reader announcement checks remain open.

## Phase 13 narrow administrator tables

Operations and Platform Reports expose named, keyboard-focusable scrolling regions for their tables. A 320px Chrome viewport against a production build with fixture data verified that Tab reaches each region, Arrow Right scrolls the table, and the page itself has no horizontal overflow. The development and production full-stack acceptance journeys verified the regions in authenticated administrator responses.

## Phase 13 SSR session isolation and service recovery

Both Vite development and the production Node server passed the proxy and SSR acceptance scenarios. The same account URL rendered two distinct signed-in sessions and an anonymous session, with private content kept out of the other responses. After stopping the fixture backend, both proxies returned a sanitized 503 with a request ID and no-store caching. Account and catalog SSR showed service-unavailable responses with no cached account data. The catalog returned 200 after the upstream restarted, with the same frontend process.

Frontend verification passed type checking, lint, formatting, contract synchronization, the production build, 20 unit and shared tests, two proxy and SSR scenarios, and two real Rust acceptance journeys. Browser hydration and full accessibility and performance acceptance remain open.

## Phase 13 worker restart

A real Rust worker recorded a successful broadcast tick against the database restored in [[28 - Phase 14 Recovery Rehearsal]]. The rehearsal stopped the worker, queued a due announcement, and checked that the next process delivered it once. A further restart left the persisted delivery and recipient timestamps intact. The rehearsal covers in-app announcements. External delivery retries, dead-letter operations, and hosted alerts still need separate acceptance.

## Public system status

`/status` uses credential-free liveness and readiness calls and serves a no-store status document. The refresh is a GET form and can submit without JavaScript. Development and production proxy suites verified healthy and unavailable states and confirmed that the health requests omit a cookie even when the page request has one. Local preview smoke confirmed the status page renders schema 17.

## Announcement delivery and worker recovery

Both web acceptance modes scheduled an announcement, confirmed the upcoming delivery in Operations, moved the fixture to due, and launched the real worker. A stale prior broadcast observation became fresh, the opted-in traveler received the announcement, and the queue excluded it after delivery. The Rust broadcast suite separately verifies recipient targeting and that repeated processing delivers once.

## Production dependency advisory check

On 22 November 2026, the replacement frontend's locked production dependency tree returned zero known advisories from npm audit. Frontend CI now checks production dependencies and fails on high or critical advisories. This check depends on the registry advisory service. Development tooling and the Rust dependency advisory review remain separate acceptance work.

## Browser response headers — 27 November 2026

The web server now sends `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`. Vite uses early middleware so SSR responses receive the same protection as the production Express server. Embedding FindoTrip in an iframe is intentionally denied. Development and production proxy scenarios verify the headers on the rendered status page alongside the existing session, streaming, outage and recovery checks. Type checking, lint and the production build passed. This is a bounded P13-06 hardening change, not full security acceptance; CSP, hosted edge configuration, real payment sandbox and native device acceptance remain open.

## Browser persona acceptance

With disposable PostgreSQL and the standard identity acceptance prerequisites,
run the production test with a Playwright Core module and installed Chrome.

```sh
PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs CHROME_BIN=/usr/bin/google-chrome-stable   node --test --test-name-pattern='^production:' acceptance/identity.test.mjs
```

Chrome 158 and Playwright Core 1.56.1 verified isolated sign-ins for a customer,
guide, property owner, vehicle owner, and administrator. The customer was denied
the administrator page. Property and vehicle applicants submitted applications,
the administrator approved them, and each approved account opened listing
management. The Chrome suite also verifies a tour booking from resource selection and quote through hold, submission, guide acceptance, voucher, and cancellation with refund entitlement. The property journey verifies browser photo upload, listing review and publication, room-night inventory, quote, hold, provider acceptance, voucher, and cancellation. The vehicle journey verifies browser upload of a photo and a private PDF, listing review and publication, rental inventory, quote, hold, provider acceptance, voucher, and cancellation. Administrator credential access succeeds and the customer receives 404.

The production Chrome run also verified guide listing creation, administrator approval, publication, departure scheduling, and booking against the new departure. The property and vehicle journeys ran in the same suite.

## Local catalog load target

Set `FINDOTRIP_CATALOG_LOAD=1` for the production identity acceptance test.
The test adds 2,400 synthetic published properties across three cities in its
disposable PostgreSQL database. The workload runs 120 filtered, sorted, paged
catalog requests through 12 concurrent clients, following three warmup reads.
The local target is p95 at or below 500 ms with zero errors and exact
filtering, pagination, and price ordering. This is a local acceptance budget.
Hosted traffic and capacity targets remain open.

## Local inventory contention target

Set `FINDOTRIP_INVENTORY_LOAD=1` for the production identity acceptance test.
Twelve verified buyers submit two independent holds each at once for eight
shared seats, with two seats per request. The local target is p95 at or
below 2,000 ms, exactly four successful holds, and twenty capacity conflicts.
The fixture checks the PostgreSQL allocation count before and after cancellation.

## Local chat stream target

Set `FINDOTRIP_CHAT_LOAD=1` for the production identity acceptance test.
Twenty-four streams split across two API replicas subscribe as the traveler or
provider of one conversation. A real message must change every subscriber's
cursor with p95 at or below 4,000 ms. An unrelated administrator must receive
404 from both replicas. The latency budget allows for the two-second polling
interval.

With Chrome configured, repeat this test across six independent booking
conversations, using a cancelled and completed booking for each service. Two
API processes must each accept a traveler and the correct provider in each
conversation, for 24 streams total. Both processes must deny every unrelated
provider. Send to all six concurrently and apply the same 4,000 ms p95 limit.
Each of the four listeners for a conversation must see its exact database
event ID. Verify that the provider can fetch the correct message and that a
retry creates no second copy. Keep session values and message contents out
of the timing log. Hosted traffic remains a separate exercise.

## Local announcement worker target

Set `FINDOTRIP_WORKER_LOAD=1` for the production identity acceptance test.
Two worker processes share disposable PostgreSQL and drain 30 due traveler
announcements. Of 600 synthetic travelers, 500 opt in. All announcements must
be delivered within 25 seconds with exactly one receipt per opted-in fixture
traveler and no receipts for the other 100. Hosted queue limits remain open.

With `PLAYWRIGHT_MODULE` also set, the same inventory workload runs against the
property and vehicle listings created by the Chrome test. Each service gets 24
simultaneous holds from 12 buyers and uses the same 2,000 ms p95 budget. Expected
winners are two room holds covering both nights and one vehicle hold for the
same interval. PostgreSQL verifies the allocation counts and their release.
