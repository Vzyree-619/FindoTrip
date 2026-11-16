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

Continue with P10-03 response templates and approval/document context. Then build scheduled broadcasts, targeting and delivery receipts, SLA and bounded automation, and the abuse and moderation workflows. P10-08 and P10-09 remain open for those capabilities. See `docs/ticket-contract.md` in the Rust repository for implemented API and access limits.

Phase 7 real Stripe sandbox acceptance remains independently open.
