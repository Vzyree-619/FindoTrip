---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# Data Model and Database Design

## Current source model groups

All 62 active models and all 22 enums, including every field/default/index/relation annotation, are in [[Inventories/Data Dictionary]]. These are schema intent, not an inspected live dataset.

| Domain | Active models |
|---|---|
| Identity/profiles | User, CustomerProfile, PropertyOwner, VehicleOwner, TourGuide, SuperAdmin, PasswordResetToken |
| Configuration | PlatformSettings, PaymentGateway, AcceptedPaymentMethod, FeatureToggle, PlatformLimit, MaintenanceMode, PlatformSetting, EmailTemplate, NotificationSetting, SecuritySetting |
| Marketplace | Property, RoomType, Vehicle, Tour, Document, UnavailableDate, MaintenanceRecord |
| Availability/pricing | RoomInventoryDaily, RoomAvailability, SeasonalPricing, SpecialEventPricing, DiscountRule |
| Transactions | PropertyBooking, VehicleBooking, TourBooking, Payment, Commission, Payout, Coupon |
| Reviews/discovery | Review, Wishlist, Analytics |
| Support | SupportTicket, SupportMessage, ResponseTemplate, SupportBroadcast, SupportAnalytics |
| Safety/audit | UserBlock, UserFlag, UserViolation, AbuseReport, ChatAuditLog, AuditLog |
| Communication | Conversation, Message, ChatNotification |
| Analytics | PlatformAnalytics, PerformanceScore, RealTimeActivity, ChatAnalytics, ChatInsight |
| Operations/content | ErrorLog, ActivityLog, Job, Notification |

## Current design issues to avoid copying

- MongoDB ObjectIds are used throughout; arbitrary string `serviceType`/`bookingType` IDs emulate polymorphic foreign keys.
- User profile IDs, provider User IDs and provider-specific profile IDs are easy to confuse.
- Money is `Float`; fee/commission semantics vary across helpers.
- `PlatformSettings` and `PlatformSetting`, multiple notification stores/helpers, and multiple inventory models create competing sources of truth.
- Chat participants are arrays and per-user unread/read timestamps are JSON maps, updated with read/modify/write patterns.
- `RoomInventoryDaily` lacks a compound unique constraint on `(roomTypeId, date)` in the inspected schema.
- Role/schema fields are referenced inconsistently across application files. [[Inventories/Schema Drift]] lists 21 unknown delegate names; it does not cover every field mismatch.
- Raw Mongo commands use additional legacy collections (`Hotel`, `HotelBooking`, `CarRental`, `Tours`, `Activities`) outside the active schema.
- Derived counters/ratings/statuses are updated through multiple pathways without a single reconciliation mechanism.

## Target database recommendation

Use PostgreSQL for the clean rewrite. This is a design recommendation, not a requirement the user previously imposed. Relational constraints and transactions suit bookings, nightly allocation, payments and accounting. No live migration is required by the user. If a useful dataset must be retained, add a bounded export/import task; do not copy all legacy state by default.

PostgreSQL supports range types and exclusion constraints suitable for preventing overlapping resource reservations. They do not by themselves solve multi-unit room or seat capacity; those need row locking/conditional updates and transactional allocation. [PostgreSQL range documentation](https://www.postgresql.org/docs/current/rangetypes.html).

Use SQLx migrations/repositories. Its checked query macros and offline metadata can support CI checks; dynamic queries still need separate testing. [SQLx documentation](https://docs.rs/sqlx/latest/sqlx/).

## Proposed logical tables

| Aggregate | Tables and key invariants |
|---|---|
| Accounts | `users`, `user_roles`, `sessions`, `native_refresh_sessions`, `access_tokens`, `oauth_accounts`, `password_reset_tokens`, `user_preferences`; normalized unique email, revocable hashed sessions, token expiry/use |
| Providers | `providers`, `provider_capabilities`, `provider_profiles`, `provider_documents`, `approval_events`; actor User differs from provider organization/profile |
| Catalog | `listings` common identity/ownership/status, `properties`, `room_types`, `vehicles`, `tours`, `listing_media`, `amenities`, `listing_amenities`; subtype matches listing kind |
| Inventory | `room_nights` unique room/date, `inventory_allocations`, `vehicle_reservations`, `tour_departures`, `tour_seat_allocations`; positive capacity and no oversell |
| Pricing | `pricing_rules`, `discounts`, `coupons`, `coupon_redemptions`, `quotes`, `quote_items`; currency/minor units, expiry, policy version, scoped rules |
| Bookings | `bookings` common lifecycle/customer/provider/price snapshot, `stay_booking_details`, `vehicle_booking_details`, `tour_booking_details`, `booking_events`; exactly one correct subtype |
| Payments | `payment_attempts`, `payment_events`, `refunds`, `webhook_receipts`, `idempotency_keys`; unique external event/attempt references, amount/currency checks |
| Accounting | `ledger_transactions`, `ledger_entries`, `commission_policies`, `payouts`, `payout_items`; balanced entries by currency, reserved payable balance |
| Reputation | `reviews`, `review_category_ratings`, `review_replies`, `review_reports`; unique booking review, matching customer/service |
| Communication | `conversations`, `conversation_members`, `messages`, `message_attachments`, `message_revisions`, `message_receipts`; membership, stable cursor and client message IDs |
| Support | `support_tickets`, `support_messages`, `support_assignments`, `internal_notes`, `response_templates`, `broadcasts`, `broadcast_deliveries`, `automation_rules`, `automation_runs`; internal notes separated |
| Safety | `user_blocks`, `abuse_reports`, `moderation_actions`, `audit_events`; authorization and retention rules |
| Delivery | `notifications`, `notification_preferences`, `outbox_events`, `job_attempts`; idempotent delivery/retries |
| Configuration/content | `platform_settings`, `feature_flags`, `email_templates`, `jobs`, `inquiries`, `content_pages`; typed validated public/private projections |
| Reporting | Domain events plus materialized/reporting views; derive revenue and performance from persisted facts, with definitions/version |

This is logical design, not a finalized SQL schema. Phase 3 freezes identity/provider foundations; each domain phase supplies its own reviewed migrations. Avoid speculative dozens of unused columns/tables up front.

## Storage conventions

- New internal IDs: UUIDs generated by the backend; external display booking numbers are separately unique and non-secret.
- UTC timestamps with explicit timezone-aware types. Local service dates use SQL `date` plus named service timezone.
- `bigint` minor-unit amounts and ISO currency; rate/percentage precision defined separately.
- Foreign keys and check constraints for invariants; unique indexes for idempotency and deduplication.
- Common booking row plus typed detail table; add deferred checks/application transactions to ensure exactly one correct subtype.
- Core facts are typed columns. JSONB is appropriate for versioned snapshots/preferences/adapter metadata, not as an excuse to skip constraints on ownership or amounts.
- Public DTOs never expose password hashes, bank secrets, reset tokens, internal notes or raw gateway payloads.
- Retention is per domain; deleting an account should not cascade away financial evidence that must remain under the chosen business policy.

## Fresh-start data and optional import

Default fixtures cover five personas, multiple providers, approved/pending/rejected listings, each service category, prices/calendar rules, exhausted inventory, pending/paid/offline/cancelled bookings, reviews, chat and support. Fixtures must be deterministic and separate from production startup.

If import is needed: export a controlled subset → validate IDs/ownership/enums → map old IDs → transform floats with documented rounding → import into staging → reconcile counts/totals/media references → review anomalies. Do not import authentication cookies, reset tokens, guessed balances, fabricated bookings, or plaintext passwords from seed routes.

## Implemented catalog schema update — Phase 4

The rewrite now runs PostgreSQL schema 3: common revisioned listings, separate typed property/vehicle/tour JSONB details, stable soft-archived room rows, owned media/attachment relations and a canonical published-listings view. The legacy dictionary above remains the original reference, not this new schema's authority. Read [[18 - Phase 4 Catalog Report]] and the actual additive SQL migration for current fields and visibility rules. Canonical date capacity/allocation and authoritative pricing are still Phase 5.
