# Phase 5 — Inventory, availability and pricing

Implemented on 6 November 2026. This report supersedes the partial Phase 5 checkpoint. Tasks P05-01 through P05-08 are complete. Phase 6 booking/holds is the next separately authorized phase.

## Delivered behavior

The Rust API owns all availability, pricing, eligibility, permissions and quote snapshots. The React Router frontend uses the same versioned JSON API and generated TypeScript client intended for a future React Native application. Native requests accept UTC `Z` instants, use bearer authentication and omit browser cookies. Monetary values remain integer minor-unit decimal strings; no JavaScript floating-point total is authoritative.

### Inventory and scheduling

- Properties have explicit per-room, per-local-night capacity, blocks and allocated counts. Missing configurations/dates return `not_configured`; listing room metadata never implies sellable capacity. Checkout is excluded. Stay length is 1–90 nights subject to configured minimum/maximum; the horizon is bounded at 366 days. Calendar rows can show individual nights even when a longer minimum stay applies; the full availability/quote check enforces stay restrictions.
- A named IANA timezone governs service dates and pricing. Provider schedule inputs must carry an offset valid for that zone. DST gaps are rejected and fold offsets resolve explicitly. Public/native instant requests normalize RFC3339 offsets, including UTC `Z`.
- Vehicle occupancy uses half-open UTC intervals and adds turnaround buffer to the occupied end. PostgreSQL GiST exclusion constraints prevent concurrent overlaps. Billing rounds elapsed time up to an hour or 24-hour unit, retaining microsecond precision. Each billing unit receives the rules for its local service date; crossing midnight does not apply the first day's override to the whole trip.
- Tours have stable departure resources, shared seat capacity or a private group allocation consuming the whole departure. Private requests use quantity one. Active guide departures cannot overlap across different listings. Changes cannot invalidate existing allocations. Inactive schedules remain stored; active future schedules are bounded to 100 per listing.
- Room allocation counters are maintained by database triggers. Counter constraints prevent negative stock or capacity reductions below allocations. Allocation helpers lock configuration rows, order resource/date locks and share caller transactions. Catalog room archival/capacity edits respect allocated rooms. These are internal primitives for Phase 6, not a booking API.

### Pricing

Base resource prices, exact daily overrides, seasonal date/weekday rules and event multipliers are scoped to the resource. Daily overrides win over seasonal rates; priority then stable rule ID resolves ties. Event rules use their own priority/ID selection. Malformed foreign-resource rules cannot change another resource's price.

Checked integer arithmetic computes multiplier and discount per service unit, then quantity. A configured fixed fee occurs once on the first quote line. Tax is rounded half up on each line's discounted amount plus its applicable fee. Totals are checked sums of explicit line components. The initial server-owned discount eligibility policy is verified email; anonymous calendar prices therefore may differ from an eligible signed-in quote. Rates/fees are capped at 1,000,000,000,000 minor units, discounts/tax at 10,000 basis points and event multipliers at 100,000 basis points. Input quantities are bounded to 1,000; overflows fail safely. PKR is the current currency.

Calendar row amounts are indicative single-unit calculations, including any fee for that individual request. Adding calendar cells is not a full-stay quote. Request the complete range to receive authoritative itemization.

### Quotes and discovery

Quotes are immutable, account-owned observations expiring after five minutes. The snapshot records listing revision, configuration version, requested range/quantity, timezone, rule selections, every price component and total. Submitted totals/unknown fields are rejected. Quote reads return 404 to other accounts and 410 to the owner after expiry. Current configuration version and a changed flag accompany the unchanged snapshot; the web page prompts a fresh check when settings have changed. Quotes do not reserve stock or promise later availability.

Public resources, calendars, availability, alternatives and date-aware search use published listings with active approved providers. Matching uses a consistent read snapshot. Date search accepts at most 20 candidate listing IDs; the initial web interface checks the first 20 category candidates and states that bound. One available resource is returned per matching listing. Alternative searches inspect the next 14 days and return at most five matches; tours use actual departures.

Provider/admin configuration reads and calendar reads also work for unpublished owned listings. Configuration writes are atomic, role/ownership checked and optimistic-version checked. They support up to 100 explicit room-date edits, rate/rule replacement and departure/block controls. The frontend provides structured forms, calendar rendering, real unavailable states, alternatives, detailed price breakdowns and owned quote pages. It does not display fabricated capacity.

## Implemented API

All paths below use `/api/v1` and the existing safe request-ID envelopes.

| Method | Path | Access / purpose |
|---|---|---|
| GET, PUT | `/provider/listings/{id}/inventory` | Authorized owner/admin; read/versioned atomic edit |
| GET | `/provider/listings/{id}/calendar` | Authorized owner/admin, including unpublished listings |
| GET | `/listings/{id}/resources` | Public configured resource choices |
| GET | `/listings/{id}/calendar` | Public bounded calendar |
| POST | `/listings/{id}/availability` | Public complete-range availability and pricing |
| POST | `/listings/{id}/alternatives` | Public nearby available ranges |
| POST | `/catalog/availability` | Public bounded date-aware candidate matching |
| POST | `/listings/{id}/quotes` | Authenticated owner of new quote; browser CSRF applies |
| GET | `/quotes/{id}` | Quote owner, expiry and change metadata |

Web routes: `/inventory/:id`, `/availability/:id`, `/quotes/:quoteId`, `/date-search`. Existing listing management/review/detail pages link these flows. Shared package exports all corresponding typed methods, including private provider calendars.

## Persistence and operations

Migration `202611060001_inventory.sql` advances schema metadata from 3 to 4 and enables `btree_gist`. New tables cover configurations, resource rates, room-night stock, departures, occupied vehicle windows, scoped pricing rules, allocations and immutable quotes. Existing migration files remain unchanged. Readiness requires schema 4. Back up PostgreSQL and existing media together.

Run `cargo run --locked --bin db -- migrate` before starting the new API. The additive `inventory-fixtures` CLI first ensures synthetic catalog fixtures, then configures 14 room nights (including a blocked night), a vehicle and one future tour departure. It refuses production and does not overwrite existing inventory configurations. No real-user accounts, external messages, payments or cloud resources are created.

## Verification

59 automated tests/journeys pass: 40 backend (19 default, two schema/database, eight identity, six catalog/media, five inventory) and 19 frontend/shared (15 unit, two proxy, two full-stack journeys). The opt-in PostgreSQL suites create/drop uniquely named disposable databases rather than modifying application tables.

Coverage includes DST gap/fold and adjacency, deterministic rule selection/resource isolation, 3,800 enumerated rounding cases, minimum stays, atomic bulk rollback, concurrent last-room allocation, capacity reduction rejection, immutable/foreign/expired quotes and changed settings, provider calendar ownership, vehicle buffers and date-specific multi-day billing, guide cross-listing exclusion, shared/private tour capacity, allocated room protection, repeatable fixtures and all previous identity/catalog/media checks.

Real full-stack journeys run both development and built production frontend servers against a test Rust API. They exercise provider inventory forms, public calendar and availability, native quote transport, web quote redirect/itemization, date matching, then changed capacity with an unchanged saved quote. Production frontend mode does not imply production backend mail/cloud acceptance.

Rust formatting, strict Clippy, all-target checks, locked release binaries, generated OpenAPI/client consistency, web types/lint/format and production build are checked. Machine evidence is in `Inventories/phase-5-checks.json`. Earlier phase evidence is historical and remains unchanged.

## Next phase and material limits

Phase 6 must introduce durable expiring holds/bookings, idempotency, expiry processing and transactional revalidation/allocation. It must recheck active permissions, published listing revision, configuration version, quote expiry and complete capacity under ordered locks in the same transaction; a quote must never become a reservation merely because its snapshot says available. There is no public stock-allocation, booking, payment, cancellation/refund or chat endpoint yet.

Live production email, real S3 credentials/bucket/durability acceptance and an actual React Native app/device test remain later gates. Native compatibility here means a shared transport/DTO/auth contract, not completed mobile implementation. No remote push, deployment or payment action occurred. Legacy code remains a feature reference until replacement acceptance allows removal.

The user controls phase boundaries. Continue autonomously through an authorized phase, including implementation, checks, documentation and commits; do not stop at internal checkpoints. Stop after the complete phase report and await authorization for Phase 6.
