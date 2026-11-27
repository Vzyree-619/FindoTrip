# Phase 10 support ticket handoff

Started 16 November 2026 after Phase 9. The first verified slice adds durable, booking-linked support tickets and privacy-scoped staff operations on schema 9. The Phase 10 milestone remains open.

## Shipped in this slice

- Requesters can create a categorized support ticket, submit public replies with an optional private photo, reopen a resolved ticket and rate a resolution.
- Current administrators can work the staff queue, assign a ticket, set priority, request a reply and resolve with requester-visible text. An authorized requester reply moves a waiting ticket to open.
- Staff-only notes and the actor-stamped audit history are separate from requester responses and routes.
- Booking links resolve only for the booking customer or its provider after submission. Linking does not share the ticket with the other party.
- The frontend exposes `/tickets`, `/staff/tickets` and links from booking detail and support. The Rust API and generated shared client expose the same authorized workflows for a future React Native client.

## Evidence and next work

The PostgreSQL tests cover staff-only notes, requester and foreign-account denial, photo ownership and read access, state changes, invalid transitions, ratings and reopen. Both frontend modes verify a requester opens a booking-linked ticket, staff records a private note, the requester cannot read that note, and the requester sees and rates the published resolution.

After the ticket foundation, the implementation added the P10-03 follow-ups below. Scheduled broadcasts and delivery receipts, SLA and bounded automation, and abuse and moderation workflows remain open. P10-08 and P10-09 remain open for those capabilities. See `docs/ticket-contract.md` in the Rust repository for implemented API and access limits.

Phase 7 real Stripe sandbox acceptance remains independently open.

## Templates and follow-up documents

P10-03 adds schema 10. Staff can create, edit and archive plain-text reply templates. Sending a template verifies the preview still matches and copies its text into the public conversation. Updating a template cannot change previously published replies.

Staff can request a PDF, then review the submitted file once with a requester-visible reason. Only the requester can submit a finished, owned PDF. Staff can download it only after it has been linked. Files are private to the requester's ticket and active staff. The case history records requests, submissions and decisions.

Providers can open a ticket from their own listing management or enrollment screen. The ticket carries the current approval status and listing revision without changing the underlying approval. A foreign listing or enrollment reference is rejected.

The next section records P10-04. P10-05 through P10-09 remain open for the rest of the operations phase.

Follow-up verification passed all 65 local checks and journeys, including staff template publishing, archived template exclusion and stale preview checks, PDF submission/review and direct download isolation, and owner-scoped listing and enrollment links.

## Scheduled announcements

P10-04 adds schema 11 and two screens. Staff schedules a plain-text campaign at `/staff/broadcasts` and tracks counts for delivered and read copies. Accounts opt in, read, and mark their own deliveries from `/announcements`. Audiences are all eligible accounts, approved providers, and travelers without an approved enrollment. Active status, verified email and opt-in are evaluated when the worker selects recipients. The worker claims one campaign at a time within a transaction, and uniqueness prevents duplicate receipts. Canceled and future campaigns are excluded.

Broadcasts stay inside the app. The worker records inbox delivery separately from read status. Scheduling, database concurrency, cancel and mark-read are covered in isolated PostgreSQL. The frontend acceptance journeys exercise the actual worker, staff scheduler, separate provider and traveler accounts, and the recipient inbox. See the Rust `docs/broadcast-contract.md` for boundaries and endpoints.

Continue with P10-05, versioned SLAs and bounded staff automation. Production audience-size load testing and the separate Stripe sandbox check remain open.

Broadcast verification passed 66 local checks and journeys. No test campaign was created in the preview database.

## Queue triage — 28 November 2026

Requester and staff ticket queues now combine state, priority and category filters. Staff can additionally choose Assigned to me or Unassigned. Assignment is derived from the authenticated staff identity and is rejected on requester endpoints; ownership scoping remains mandatory. The web Older tickets link preserves every active filter. Existing shared client query support and generated OpenAPI expose the same API for native callers. No schema migration is needed.

The disposable PostgreSQL ticket test verifies matching and excluded combinations, invalid query values, foreign requester isolation, denied staff access, assignment changes and 50/51-row filtered pagination without duplicate IDs. Both full development and production web acceptance journeys pass, including populated and empty queue views and requester rejection of staff-only filters. Type checking, lint, formatting, contract synchronization, production build, 20 frontend unit tests and Rust Clippy passed. P10-08 advances; SLA, bounded automation, moderation and production-scale queue performance remain open. The existing update-time cursor can move tickets between pages during concurrent changes; this is not snapshot pagination. Phase 7 independent sandbox acceptance remains open.
