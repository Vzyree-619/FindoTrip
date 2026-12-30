---
project: FindoTrip
phase: 11
date: 2026-11-16
tags: [findotrip, administration, rewrite]
---

# Phase 11 Administration Handoff

> This report preserves the original implementation. Start at `/admin/overview` for the current staff dashboard. [[34 - Web Interface Guide]] covers queues, reports and money. [[35 - Web Verification]] records the latest checks. Request diagnostics are now shared across API replicas with 24-hour retention.

The schema 42 reporting follow-up is in [[34 - Web Interface Guide#Provider responses and listing performance]]. Staff can follow unanswered requests by provider. Providers can compare their own listings. [[35 - Web Verification]] records the reconciliation checks, load samples and migration evidence.

Account management, listing moderation, and the booking queue and calendar are verified locally. The Rust administration contract is available in the backend repository at `docs/administration-contract.md`.

## Accounts and provider approvals

- Open `/admin/accounts` as an administrator. Search by display name or email and filter by account status, role, and email verification. The list uses a 50-record cursor.
- Open an account to see status, verification, provider enrollment capabilities, and recent account-management events with actor IDs. Existing provider review screens handle enrollment decisions.
- Suspend or reinstate an eligible account, record manual verification, or grant or remove administrator access. Each change requires a reason. Role changes also require the acting administrator's password. Changes to access revoke the target's existing browser and native sessions.
- The backend checks active administrator access independently of the UI. It rejects self-changes, direct suspension of an active administrator, and reactivation of deactivated accounts. Existing CSRF protection applies to cookie mutations.

## Booking queue

- Open `/admin/bookings` to filter stays, vehicles, and tours by effective status and overlapping service dates. Dates on the web use Pakistan time. The API accepts explicit RFC 3339 instants. The end date is exclusive.
- Booking links reuse the existing booking detail and staff actions. Open `/admin/bookings/calendar` for seven consecutive days starting at a chosen Pakistan date. A booking appears on every day it overlaps. The view uses the queue's 50-result pages.
- Both screens use the shared versioned API and generated types. Native clients can use the same routes with an access token.

## Listing administration

- Open `/listing-review` and filter by search text, service type, status, or featured state. The cards display existing property, room, vehicle and tour details and decision history.
- Staff can publish an approved revision, feature or unfeature a published listing, send a listing back for changes, or archive it. Staff actions require a reason and enforce the listing revision. Unpublication clears featuring and requires review before republication. Archived listings retain historical room and booking references.
- Open `/catalog?featured=true` to see featured listings that satisfy the normal publication rules. Existing records default to unfeatured under schema 12.
- On a property card, **Archive a room type** removes an eligible room from active inventory and returns the listing to review. An audit entry records the room ID and reason. The archive is blocked for the final active room or a room with allocations. Listings can still be archived as a whole.
- Archived room rows and configured pricing rules are retained. Inventory editing returns active room resources only. The action bumps both revisions to reject stale listing forms, inventory edits, and quotes.

## Platform settings

- Open `/admin/settings` to pause or resume new booking holds. Every change checks the revision and records the administrator, reason, and timestamp.
- The new-hold transaction reads the setting under a shared lock after checking idempotent replays. Paused requests return `BOOKING_HOLDS_PAUSED`. Existing holds, booking changes, payment processing, and background expiry keep their normal paths.
- Schema 13 defaults to open. The setting and audit are available through the shared authenticated JSON API. Credentials remain in runtime configuration.

## Platform reports

- Open `/admin/reports` and choose a Pakistan date range with an exclusive end date. Each report uses one database snapshot, includes its timestamp, and accepts up to 93 days.
- Gross is the quoted value at first confirmation. Collections are grouped by recorded capture time. Confirmed offline payments remain distinct from Stripe. Completed refunds use the Stripe refund transfer or the audited offline confirmation time. Undated refunds are flagged separately and excluded from dated totals. Exact minor units travel through the shared API as strings.
- Booking counts use a hold-creation cohort. Submitted, ever-confirmed and cancelled outcomes are observed through the cutoff and can overlap. Support counts use a ticket-creation cohort and first public staff replies. The mean covers answered tickets only. Zero observations yield an unavailable mean.
- **Download CSV** exports the selected bounds as an administrator-only attachment. It takes a fresh snapshot and includes its timestamp. It preserves integer PKR minor units and leaves unavailable values blank.
- Provider response uses requests submitted in the selected period. A response counts when the first decision is a confirmation or rejection from the booking provider. The mean uses those responses only. CSV includes both counts and the mean.
- Booked capacity reports show confirmed and completed room nights and shared tour seats against current configured capacity after blocks. Private departures are outside the shared-seat measure. Room nights use the inventory timezone. Departures use start instants. Historical capacity, actual attendance, and production volume checks remain open.
- Support response targets are selectable from 1 to 168 elapsed hours and default to 24. The report and CSV show tickets replied to within target, missed, or awaiting their deadline. The target is a report input. Versioned policies and business-hour calendars remain open.

## Operations

- Open `/admin/operations` to see recorded worker outcomes and the count of booking notifications due for delivery. The worker writes observation timestamps after each tick. An observation older than 45 seconds is marked stale.
- The job table describes background work across worker instances. A successful tick may have an empty queue or a disabled integration. External infrastructure monitoring remains open.

- Open `/admin/audit` to follow a subject, actor or system action. Filter by category, action and an optional interval of up to 93 days. The feed includes selected account, listing, settings, moderation and inquiry changes. The current-page CSV omits display names and private reasons. A changed selection requires another review. See [[34 - Web Interface Guide#Audit history]].

- Open `/admin/requests` with a server-generated request ID. Schema 32 shares recorded validation and server errors across replicas for up to 24 hours. Each process also keeps its latest 256 failures as a fallback. Only the local fallback is lost on restart. The result includes method, route template, status, elapsed time and observation time. The worker removes expired records.

## Verification

47 Rust checks and 20 frontend checks passed. The isolated PostgreSQL tests covered denied access, administrator role changes, suspension, and revoked sessions. The development and production web journeys both exercised account filters, manual verification, suspension, reinstatement, audit history, and the booking queue. The local API reported schema 11 ready. Signed-out requests to the API and both web routes returned 401. Generated contracts matched the Rust export.

Backend commit `3666282fe0a5b290c23844e05f05af0619a20e13`. Frontend changes and this handoff are committed together. See `Inventories/phase-11-admin-checks.json` for the verification record.

The listing and calendar update passed 67 local checks, including fresh PostgreSQL schemas and both web journeys. The local upgrade reached schema 12. Acceptance exercised denied listing mutations, moderation and public featuring, preservation of existing bookings after archival, and a filtered calendar visible only to staff. Backend commit `0ad718464715b15d4ca416854fdcedd9ce4ac6d5`. See `Inventories/phase-11-listing-calendar-checks.json`.

The room administration update kept schema 12 and passed all 67 local checks. PostgreSQL tests covered denied access, allocation protection, the final active room guard, and inventory revision invalidation. Both web journeys verified that staff could archive an eligible room and see the recorded reason. Backend commit `cd53557f7b9eca60069ac2c46b7c18c69e1f6733`. See `Inventories/phase-11-room-checks.json`.

The booking pause update passed all 67 local checks. Both web journeys verified staff authorization, stale-setting rejection, audit history, paused checkout, booking after resuming, exact hold replay, and submission of an existing hold during a pause. The local API is ready on schema 13. Backend commit `07644ee6a2e67fe75568a5bc13f4b954ad7ee07f`. See `Inventories/phase-11-settings-checks.json`.

The reports passed both development and production web acceptance with known offline totals and authorization checks. The synthetic Stripe ledger regression reconciled 30,000 minor units collected, 2,500 refunded and 27,500 net. The 67-check local suite passed, and the preview remained on schema 13. Backend commit `903e74b476d11a9a5a1a334bfc06595f773adf5f`. See `Inventories/phase-11-report-checks.json`.

CSV export and worker health passed all 67 local checks. Both web journeys verified download access and totals, and observed the live worker updating health after a broadcast. The local preview reached schema 14 and recorded all five jobs. Backend commit `e6c9a3914ab46c5e4875e055774f5c3c914a8790`. See `Inventories/phase-11-operations-checks.json`.

The audit history update passed all 67 local checks on schema 14. Both web journeys verified administrator access, subject and category filters, cursor ordering, and exclusion of free-form details. Backend commit `9902bdab2df17980a6fcece2d5a2ce6fb0effba9`.

Request diagnostics passed all 67 local checks on schema 14. Both web journeys verified staff-only lookup by request ID, a missing ID, and removal of submitted path and query values. Backend commit `e85334a4cf6e6595c4b4e07a6e80ee6468d9295e`.

Provider response metrics passed all 67 local checks. Both web acceptance runs verified the submitted cohort, one provider decision, and the CSV response count. Backend commit `821e2e0ad8f96116a89b6a2065032e73a661b978`.

Booked capacity passed all 67 local checks on schema 14. The PostgreSQL fixture verified one booked room night out of two configured. Both web journeys verified two of eight seats booked and zero after cancellation. Backend commit `f6545620ffed8b570b9ad032d66aac0f498391a2`.

Support reply target reporting passed all 67 local checks on schema 14. Both web journeys verified within-target, missed, and awaiting-deadline counts, invalid target rejection, and CSV target propagation. Backend commit `15acba49b1ccbddb7c7c2d5f846acbb8ce8dc9c1`.

## Resume

P11-02 and P11-03 are complete locally. P11-04 has verified booking pause and duration controls. Inventory which additional operational controls are backed by real configuration before extending the typed API. Keep gateway credentials in runtime configuration.

P11-05 and P11-06 have a verified first report. Current service-date room and shared-tour utilization is verified. Schema 33 records capacity revisions from migration onward. The report and CSV show booked utilization at service start for covered past dates. Reports also show booked units with completed and no-show outcomes. Individual attendance remains open. Elapsed-hour support reply targets are verified. Versioned policies and business-hour measurement remain under P10-05. P11-07 has worker health and bounded audit history. Request diagnostics cover redacted failures across API replicas for up to 24 hours. The worker prunes expired records. The backend provides operator commands for backup, archive inspection, and transactional restore. The local PostgreSQL 18 recovery rehearsal verified those commands on schema 32. Hosted infrastructure health and network controls remain open. The historical utilization query was rehearsed with 550,800 synthetic revisions on local PostgreSQL 18. Hosted query plans and broader metrics acceptance remain open.

P10-05 through P10-09 remain open in [[25 - Phase 10 Support Handoff]]. A real Stripe sandbox capture and refund remain open in [[22 - Phase 7 Finance Report]].

## Current checkpoint

The [phase ledger](12%20-%20Phase%20Ledger%20and%20Handoff.md) records the latest Phase 11 verification. This note records the implemented admin workflows, reports, exports, and diagnostics. The implementation plan retains the remaining settings, historical metrics, infrastructure tooling, and acceptance work. Phase 7 real Stripe sandbox evidence and Phase 10 automation, SLA policy, and moderation remain open. Phase 12 calendar export can proceed using the existing booking access rules.

## Booking hold duration

Administrators can set the duration from 5 to 30 whole minutes in `/admin/settings`. Schema 17 defaults to 15 minutes and preserves the prior pause state and settings revision on upgrade. Changes require a reason and use the shared revision guard. They appear in settings history and the administrator audit. The Rust API applies the new duration to new holds, capped by service start, and returns the saved expiry for existing holds and identical retries. The generated contract includes the setting for the shared native client.

Both web modes verified the form, authorization, range validation, stale revision, expiry, and audit behavior against Rust. An upgrade rehearsal migrated schema 16 with a saved pause and revision to schema 17 and preserved both. The backup, restore, and worker restart rehearsal also passed on schema 17. Migrate the target database and restart matching API and worker binaries together.

## Booking notification backlog

`/admin/operations` shows which booking notifications are due, scheduled, or retrying and the first due attempt. The retry count overlaps due and scheduled. The timestamp measures the current attempt, since backoff changes the next attempt time. The administrator-only API returns aggregates and timestamps. The frontend and shared native client use the same generated DTO. Schema 17 requires no migration for this addition.

Both real Rust web journeys verified the counts with due entries and an independent scheduled retry. The worker drained the due queue, waited for the scheduled retry to become eligible, and recorded its delivery. The independent Rust outbox regression also exercised failure and retry.

## Announcement queue

Operations now includes announcements due, future scheduled announcements, and the next future delivery. The admin-only snapshot excludes cancelled and delivered announcements and links to the existing management page. Counts use the same database snapshot as worker health and the booking notification backlog. Schema 17 needs no migration for these fields.

Audit History uses current account display names where available and preserves the account ID for lookup. Inquiry events expose the resulting status so staff can distinguish a close from a reopen. See [[27 - Phase 12 Content and Utilities Handoff]].
