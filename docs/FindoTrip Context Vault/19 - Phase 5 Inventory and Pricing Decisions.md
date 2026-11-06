---
project: FindoTrip
date: 2026-11-06
tags: [findotrip, inventory, pricing, implementation]
---

# Phase 5 — Inventory and pricing decisions

Status: implemented and verified. Read [[20 - Phase 5 Verification Report]] for the final behavior and acceptance evidence. The checkpoint sequence below is historical; all P05 tasks are complete. Phase 6 requires the next user instruction.

## Domain boundaries

A quote is an immutable price and availability observation, not an inventory reservation. Phase 6 must revalidate and allocate under the same inventory locks before confirming a hold. Neither a quote nor an availability search guarantees capacity remains free after the response.

Use server-owned resources, never a client-supplied owner, price total or available count. Every command reuses the existing active principal, provider capability, listing ownership and cookie CSRF rules. Public availability requires the existing published-listings predicate.

## Dates and intervals

- Property stays use local calendar dates with checkout excluded: `[check_in, check_out)`. Each occupied night has a canonical row keyed by room type and local date. Do not convert nights to multiples of 24 UTC hours.
- Each inventory configuration has an explicit IANA timezone, initially Asia/Karachi for new configurations. Persist that timezone with quotes. Validate names against the timezone database; do not accept fixed offsets as substitutes for a named service timezone.
- Vehicle requests use offset-bearing instants normalized to UTC and half-open intervals. Add the configured turnaround buffer to the occupied end before checking overlap. Adjacent intervals can coexist only after that buffer.
- Tours use explicit departure IDs with UTC start/end instants, named timezone and configured capacity. Shared tours allocate seats; private departures allocate the entire departure. A guide cannot have overlapping active departures, including across listings.
- Reject ambiguous/nonexistent local wall times when scheduling a departure; require an explicit offset resolving to the configured timezone. DST tests must use a zone with transitions even though Karachi currently has none.
- Bound public horizons and stay lengths. Initial limits: up to 366 days ahead, at most 90 property nights and at most 100 calendar rows per page. Bound bulk commands separately rather than silently truncating.

## Capacity and locking

Room descriptors from Phase 4 are not canonical date capacity. Create explicit configured inventory rows; absent configuration must return not_configured, never assume availability from room metadata.

Separate configured capacity, provider blocks and allocated capacity. Store allocations durably with foreign keys so future holds/bookings share one authority. Capacity cannot be reduced below allocations; removing a room archives it and must preserve its inventory/allocation references.

Lock the listing/resource configuration first, then inventory keys in deterministic resource/date order. Multi-night and bulk edits are atomic. A failure on any night rolls back the command. Vehicle and guide overlap must be enforced in PostgreSQL as well as application validation; do not implement read-then-write overlap checks without a database constraint or serialized resource lock.

The allocation contract must be available internally for Phase 6, without exposing a public booking/hold endpoint in Phase 5.

## Pricing precedence and arithmetic

All initial prices remain PKR minor-unit decimal strings at the API boundary and checked integers internally. Reject overflow and negative amounts; never parse through floating-point numbers.

Resolve each occupied service unit independently. An exact resource/date override wins over a seasonal rule; seasonal matches use explicit priority followed by a stable rule ID tie-break. A room's rules cannot affect another room/property. Define whether listing defaults apply before adding any inheritance; no implicit cross-resource fallback.

Apply the chosen base, then an explicit event multiplier, eligible discount, fixed fees and tax in that order. Use integer basis points for percentages and multipliers. Round each explicitly defined component half-up to a minor unit, preserving the pre-rounding basis in the snapshot. Sum the rounded components; do not independently recompute a different displayed total.

Eligibility comes from server state and requested options, not a client assertion. Limit discounts and multipliers to configured bounds. Record every selected rule ID/version, dates, units, currency and component in the quote. Provider changes create a new configuration version and cannot mutate issued snapshots.

## Quotes and calendars

Quote requests identify published listing, concrete room/departure where applicable, service dates/instants, quantities and supported options. DTOs reject submitted totals, currency overrides and unrecognized fields.

Quotes expire after five minutes, are owned by the requesting account and include a configuration version plus immutable itemization. Expiry is checked with server/database time. Repeating a quote request can produce another observation; it must never allocate inventory or charge a payment.

Calendar, date-aware search, alternative suggestions and quotes must call the same availability/pricing services. Calendar states distinguish not_configured, blocked, sold_out and available. Suggestions are bounded and checked through the same engine, not generated from random dates.

Provider/admin commands need explicit resource ownership, expected configuration version, bounded batches and transactional rollback. Audit changes without storing credentials. Future user-facing quote refresh must explicitly show changed prices rather than accepting a submitted old total.

## Implementation sequence

1. Add date/time/decimal validation and pure pricing primitives with boundary, rounding, overflow and DST tests.
2. Add canonical configuration, resource calendars, vehicle intervals, tour departures and durable allocation schema with database constraints.
3. Implement owned configuration/bulk-edit commands and version/audit policy.
4. Implement one availability service and one pricing service; test concurrency and resource isolation against disposable PostgreSQL.
5. Add quote snapshots/expiry and read ownership, then calendar/search/suggestion adapters.
6. Export real OpenAPI and regenerate both shared client schema copies; add portable client operations.
7. Build web calendar/provider controls and quote breakdown using actual API states.
8. Run complete backend and web/native regression gates and real-server acceptance; update the ledger/evidence and commit both repos before reporting completion.

## Required acceptance evidence

Back-to-back intervals and buffered overlaps; room-night min/max stay; private/shared departures; cross-listing guide conflicts; capacity reduction under existing allocations; atomic failed bulk edits; concurrent last-unit allocation; DST gap/fold; deterministic rule ties; cross-property isolation; decimal overflow/rounding; expired/foreign quotes; immutable snapshots after provider edits; matching calendar/search/quote results; no false available state for missing configuration.

See [[09 - Implementation Plan]] P05-01 through P05-08. These decisions are implementation defaults for this non-live rewrite; commercial tax/fee rules must remain explicit configuration, not an invented legal claim.

## Historical checkpoint: pricing and time primitives

Backend modules `src/pricing.rs` and `src/service_time.rs` now implement checked canonical decimal input, integer component rounding, resource-scoped daily/seasonal/event selection, priority/ID tie breaking, trusted eligibility discounts, fee/tax itemization, strict dates, bounded checkout-exclusive stays, IANA timezone validation, offset/DST consistency and buffered half-open instant overlap.

Rounding is now concrete: round multiplier and discount per service unit, multiply those rounded amounts by quantity, add the single quote fee to the first line, round tax on that line basis, then sum. Returned lines preserve selected rule IDs, percentage bases, component amounts and quantities. Invalid foreign-resource rules cannot affect a valid resource; duplicate IDs within the requested resource fail rather than depend on input ordering.

Verification: `cargo test --locked --lib` passes ten tests (nine new pricing/time tests plus the existing S3 protocol test), and strict all-target/all-feature Clippy passes. The rounding invariant test exercises 3,800 amount/quantity combinations. These are unit/domain checks; no inventory, allocation, quote endpoint or web availability integration is claimed. Database schema remains 3 and OpenAPI is unchanged.

This checkpoint has been superseded: persisted inventory, allocation primitives, quotes, calendars/search and web controls now pass their acceptance gates. Read [[20 - Phase 5 Verification Report]].
