# Phase 6 booking holds and lifecycle

Implemented 15 November 2026. The Rust API now creates bookings for properties, vehicles and tours using the Phase 5 quote and inventory engine. The React Router checkout and the shared mobile-compatible API use the same rules and response types.

## Booking flow

A customer opens checkout from an owned quote, supplies the guest, driver or group leader name and confirms headcount. Rust revalidates current quote expiry, the listing/provider, listing revision, pricing configuration, line amounts and capacity. The same transaction creates the booking, allocates stock, and records history and the notification event. Retries use a stable key and return the same booking. A repeated key with different details conflicts. Each quote creates at most one booking.

A hold reserves stock for up to 15 minutes. The countdown appears on the booking page. Submitting the hold makes it a provider request. The provider can accept or reject before service starts. The customer can cancel before service starts. Authorized administrators can confirm a request or cancel an active booking by ID with an audit reason. Providers can record offline payment on a confirmed booking and mark completed or no-show at or after the service end.

## Inventory and settlement

- Stays reserve every night, including the first night and excluding checkout. Guest count is bounded by the quoted room count and capacity per room.
- Vehicles reserve the quoted interval plus turnaround. Passenger count is bounded by vehicle seats. The buffer still applies after completion.
- Shared tours reserve the quoted number of seats. Private tours reserve the entire departure and validate group size.
- Expiration, rejection and cancellation release inventory in the same transaction. The worker claims expired holds and unanswered requests once, then claims booking outbox events with backoff on failure.
- The cancellation snapshot uses a 24-hour full-entitlement cutoff on confirmed bookings and retains the property's free-text terms for context. Provider/admin cancellation and cancellation before confirmation calculate full entitlement. A refund record reports whether money was collected and whether an offline review is pending. Payment starts offline due and may be recorded offline by the provider. Phase 7 adds gateway payment and refund operations.

## Access and interfaces

Anonymous access is rejected. Booking detail is visible to its customer, submitted-booking provider, and administrators. Web writes enforce the existing Origin and CSRF controls. Native calls use bearer tokens and the same decimal-string amounts. Provider date filters show bookings overlapping the requested range and paginate by booking ID. The worker delivers in-app notifications to the customer and to the provider after submission.

| Method | API path |
|---|---|
| GET, POST | `/api/v1/bookings` |
| GET | `/api/v1/bookings/{id}` |
| POST | `/api/v1/bookings/{id}/actions` |
| GET | `/api/v1/booking-notifications` |

Web entry points are `/checkout/:quoteId`, `/bookings`, `/bookings?provider=true` and `/bookings/:id`. Schema 5 adds bookings, action idempotency, append-only lifecycle events, refund records, outbox and notification projections. The Rust repository's `docs/booking-contract.md` describes operational details and exact permissions.

## Verification

The PostgreSQL integration journey races two customers for the last room, vehicle and tour seat. It verifies one winner, same-booking retries, payload conflicts, foreign read rejection, a rollback after writing multiple nights, provider acceptance, offline payment reporting, refund entitlement and one expiration event per hold. A database trigger simulates notification delivery failure. The pending outbox survives and retries after the trigger is removed.

The frontend acceptance journeys use a real isolated Rust API and database. Both frontend modes exercise the guest checkout form, countdown rendering, submission, provider acceptance and native cancellation. The isolated databases contain synthetic accounts and fixtures.

Phase 7 is the next phase. Its payment work can use the confirmed booking and immutable total, but must reconcile genuine gateway events and use dedicated payment records.

All 60 automated checks and journeys pass: 41 Rust/PostgreSQL and 19 frontend/shared checks, including both full-stack journeys. See `Inventories/phase-6-checks.json` for the commands and totals.
