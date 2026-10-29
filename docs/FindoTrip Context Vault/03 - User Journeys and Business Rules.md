---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# User Journeys and Business Rules

All target rules below are **proposed** unless explicitly labeled legacy behavior. Freeze rules with fixtures before implementing each domain; do not silently preserve a conflicting legacy default.

## Customer booking journey

1. Browse approved, published service listings; apply category/destination/date/capacity filters.
2. Open a service detail with policies, provider summary, media, rating and available choices.
3. Request an authoritative quote for exact service/date/unit/participant/options selections.
4. Log in/register if needed. The backend identifies the actor from a verified session.
5. Submit quote ID and guest details with an idempotency key.
6. Atomically validate/allocate inventory and create a time-limited hold plus pending booking.
7. Start online checkout or select an allowed offline payment method.
8. Verify the provider callback server-side; only then record captured funds. Offline bookings follow a distinct acceptance/payment-due flow.
9. Render confirmation from backend state. Browser redirects cannot change paid status.
10. View history/details, request cancellation, receive notifications, and review after eligible service completion.

Required failure states: quote expired, price changed, capacity unavailable, account inactive, listing suspended, invalid guests/options, payment failed/pending, duplicate submit, cancelled hold, delayed/duplicate webhook.

## Provider lifecycle

Register identity → choose provider capability → submit personal/business profile and documents → admin review → request changes or approve → create listing → listing approval/publication → operate inventory/pricing → accept/manage bookings → respond to messages/reviews → view net earnings/payout status.

Profile approval, document verification, listing approval, listing publication and booking availability are separate facts. A provider must not self-approve by altering a request field. Revoking approval removes public booking access according to policy without destroying historical booking records.

## Inventory rules

### Accommodations

- Dates represent local lodging nights, with `[check_in, check_out)` semantics; checkout does not consume a night.
- One canonical nightly inventory table per room type, not two competing availability models.
- Capacity cannot be negative and cannot be reduced below active holds/reservations without a resolution process.
- Room count, guest capacity and adult/child policies are different validations.
- Locks/conditional updates for every night run in one transaction; on any shortage, all allocations roll back.
- Lock nights in a deterministic order to limit deadlocks; test retry handling.
- Whole-property rentals use the same capacity concept with a defined single rentable unit or dedicated subtype.

### Vehicles

- Timestamp interval `[pickup_at, return_at)` plus optional configurable turnaround buffer.
- An active vehicle cannot have overlapping holds/confirmed reservations.
- Pickup and return timezone/location are explicit. Driver/insurance/deposit terms are quoted from stored policies.
- Deposit authorization, charge and refund/release must be modeled separately from rental revenue.

### Tours

- Each departure has a date/time/timezone, capacity, operational status and guide assignment.
- Shared tours decrement seats by participant count; private tours reserve the departure exclusively.
- Children/adults/age restrictions, minimum participants and group discounts have deterministic rules.
- Overlapping guide commitments need validation for private or guide-exclusive departures.

## Pricing rules

Legacy room helpers intend daily custom override → special event → seasonal rule → best eligible discount; fees/taxes are then added at stay level. Rebuild this as one tested pricing policy with property scoping, deterministic tie-breaking and an explainable breakdown. Never assume old constants (e.g. 5% service/10% tax) are approved commercial policy.

- Integer minor units with currency code; defined rounding at line/total level.
- Store pricing policy version and itemized price snapshot on the quote and booking.
- Discounts have eligibility, validity, combinability, usage caps and atomic redemption.
- Persist quote expiry. Repricing requires a new quote and customer acceptance.
- Server calculates totals; submitted totals are ignored or rejected.
- Display conversion rates are informational unless a supported settlement currency is explicitly selected.

## Booking state and payment state

Suggested booking states: `HELD`, `PENDING_PROVIDER`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `NO_SHOW`, `EXPIRED`. Suggested payment states: `NOT_REQUIRED`, `PENDING`, `AUTHORIZED`, `CAPTURED`, `FAILED`, `PARTIALLY_REFUNDED`, `REFUNDED`.

Do not encode refund status as the only booking lifecycle. Store a transition history with actor/reason/timestamp. Define legal transitions and effects once in domain services. Completion requires service date and permitted actor; provider rejection/cancellation releases capacity exactly once.

A late capture after hold expiry must follow a documented reconciliation path (reallocate if available, otherwise refund/manual review); it cannot blindly confirm unavailable capacity.

## Cancellations, commissions, payouts

- Freeze a cancellation policy snapshot at booking time and calculate refund eligibility server-side.
- Customer cancellation, provider cancellation, no-show and admin override have distinct authorization and accounting.
- Release inventory idempotently independently of whether gateway refund completes immediately.
- Commission can be a platform fee; provider payable balance is not the commission amount. Define gross, taxes, platform fee, provider net and settlement ownership before payouts.
- Track captured funds/refunds and adjustments in an auditable ledger; reserve payable amounts during a payout request to prevent double requests.
- A payout status update does not prove money moved; require provider transaction evidence or a real transfer adapter.

## Review rules

Authenticated customer must own an eligible fulfilled booking; reviewed service must match the booking subtype. One review per booking unless multi-item bookings are explicitly designed. Provider may reply only to its own service reviews. Hidden/deleted/moderated reviews must be consistently excluded from public aggregates. Store rating scale bounds and integer/category rules.

## Chat and guest support rules

Conversation membership is required for every read/write/edit/attachment access. A role label from request JSON is never trusted. Edits/deletions have actor checks and an audit policy. Send operations have client message IDs for retry deduplication; read receipts advance monotonically.

Guests receive a short-lived, scoped visitor session bound to a support conversation. Email is contact information, not identity proof. Public support must not attach a visitor to an existing account solely because they typed its email. Internal support notes are excluded from customer/provider responses and events.

## Defaults and open business decisions

Engineering defaults: fresh fixtures, PostgreSQL, Axum, same-origin cookie sessions, REST/OpenAPI, SSE first, no legacy route aliases. Phase 1 confirms these in decision records.

Business decisions before affected phase: provider approval criteria; whether providers also book as customers; instant versus provider-accepted bookings; hold TTL; tax/service/deposit policy; cancellation/refund schedule; shared/private tours; gateway/currency availability; who collects funds and pays providers; moderation visibility/retention. These do not block Phase 0. Do not ask all at once: surface the small relevant set at each phase boundary.
