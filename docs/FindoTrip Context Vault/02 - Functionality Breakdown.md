---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# Functionality Breakdown

## Roles and ownership

| Role | Product responsibilities | Current source basis |
|---|---|---|
| Customer | Search, detail pages, bookings, payment choice, booking history, favorites, reviews, chat, profile/preferences | `dashboard.*`, `book.*`, `register.customer.tsx` |
| Property owner | Business onboarding, accommodation listings, room types, inventory, date availability/pricing, bookings, revenue, reviews | `dashboard.provider*`, `onboarding.property-owner.tsx` |
| Vehicle owner | Business/identity onboarding, fleet/listing management, rental bookings and availability | `dashboard.vehicle-owner.tsx`, `register.vehicle-owner.tsx` |
| Tour guide | Personal/professional onboarding, tours, bookings, schedule, reviews, profile | `dashboard.guide*`, `tour-guide.*`, `register.tour-guide.tsx` |
| Super administrator | Providers, approvals, services, bookings, users, support, moderation, finance, settings, reports, jobs, audit | `admin*`, `lib/admin.server.ts` |

The active `UserRole` enum contains exactly these five roles. Some old guards/validators use `ADMIN` or `CAR_PROVIDER`; these are drift, not additional functioning roles. A user currently has one primary role and optional role profile relationships. The rewrite should allow provider capabilities without requiring duplicate customer accounts; see [[05 - Data Model and Database Design]].

## Authentication, identity, and onboarding

- Password registration/login, bcrypt hashes, cookie sessions, logout.
- Dedicated customer/property-owner/vehicle-owner/tour-guide registration screens.
- Multi-step profile completion and onboarding tracking.
- Provider business/contact/bank details, guide languages/specializations/service areas, vehicle-related credentials.
- Google and Facebook OAuth strategy code, conditionally registered from configuration.
- Password-reset token generation, expiry, used-token checks, and password change.
- Profile editing, avatar upload, appearance/privacy/chat preference screens.
- Schema includes two-factor flags/secrets and login-attempt locking fields. These fields alone do not establish a complete MFA or lockout implementation.

Status: **partial**, because multiple session systems and inconsistent helpers coexist, OAuth library API compatibility is unverified, and delivery of reset emails is stubbed.

## Discovery and public pages

- Homepage sections for stays, rentals, tours, featured content, search, FAQs, pricing/marketing content.
- Accommodation, vehicle, and tour catalog/detail experiences; multiple legacy detail variants exist.
- Search by destination/query, service category, dates, occupancy, prices, rating, type, sorting and pagination where implemented.
- Room-aware property starting prices and date availability helpers.
- Service galleries, amenities/features, provider information, review summaries, policies, share controls.
- Favorites/wishlists for all three service types.
- Weather lookup, location suggestions, currency conversion and rates.
- About/team/press/investors/careers, contact/partners/feedback/report, travel information, legal/policy/accessibility pages.
- Sitemap/robots resource files; route registration must be verified before treating these as delivered endpoints.

Status: **implemented/partial**. Some catalog fallback objects and badges use mock/random data. Shared search helpers contain stale fields and double pagination risks. Public informational content is substantial but should not be mistaken for stored editorial content or working lead pipelines.

## Accommodations and room operations

- Property types: hotel, apartment, villa, lodge, hostel, resort, guesthouse, boutique hotel, serviced apartment.
- Property profiles: location/address, facilities, images, policies, contact and provider ownership, approval/visibility, pricing, counters/ratings.
- Room types: occupancy, adult/child limits, bed layout, room size/view/floor, media, amenities/features, nightly price, unit count, room policies.
- Provider room create/update/delete/toggle screens and API source files.
- Nightly inventory edit UI and daily records.
- Date-specific blocks, available-unit override, custom price, min/max stay.
- Seasonal pricing by period, weekday and priority; event multipliers; discounts by lead time or stay duration.
- Calendar views, date-edit modals, bulk-edit interface, alternative-date suggestions, provider/admin calendar views.

Status: **substantial implementation with conflicting models**. `RoomInventoryDaily` and `RoomAvailability` overlap, and booking checks often use room totals/availability overrides instead of daily inventory. Some bulk actions and image operations remain TODOs. Pricing queries for property-wide seasonal/events require correct property scoping.

## Stay bookings

- Property/room selection, check-in/check-out, guests, lead guest contact, special requests.
- Room belongs-to-property validation and final availability check with conflict responses.
- Booking number/confirmation identifier, nightly/stay breakdown, taxes/fees, pending payment.
- Provider/customer notifications, optional booking conversation, commission/statistics helper integrations.
- Payment selection, confirmation/voucher pages, customer/provider/admin booking management.
- Confirm/reject/cancel/status updates, calendar cleanup helpers.

Status: **partial**. The main create action accepts price totals from form fields. Its availability function uses global Prisma even when called inside a transaction callback. Booking, payment, blocks and notifications are often separate writes. A transaction label does not establish concurrency-safe allocation.

## Vehicle rentals

- Vehicle catalog: vehicle type, features/specification, location, rental prices, driver and insurance options.
- Provider/fleet view and vehicle ownership profiles.
- Pickup/return dates and locations; availability via blocked date ranges.
- Daily rental amount plus selected insurance/driver fees, service/tax additions and deposit fields.
- Booking and pending payment records; pay-on-pickup option; provider notification and date blocking.
- Rental history and status views.

Status: **partial**. Source includes placeholder license details and pricing defaults. Availability checks and block creation are separate operations, creating a double-booking risk. Vehicle legal/document requirements need real input, not fabricated defaults.

## Guided tours

- Tour catalog/details: title/type, destination, duration, itinerary, inclusions/exclusions, requirements, images, guide information, policies and price per person.
- Tour-guide profile, experience, languages, credentials, service areas and schedule.
- Date/time slot, participant counts, adult/child information and lead traveler details.
- Booking, pending payment, date blocking, commission and notification integration.
- Guide booking and review dashboards.

Status: **partial**. One tour creation route is a stub and has an invalid `formData` call. Availability often treats any booking in a slot as occupying the entire slot instead of aggregating remaining seats. Decide shared-capacity versus private tours explicitly.

## Money and finance

- Payment records: amount, currency, method, transaction/gateway data, status, refunds.
- Booking payment screens and nominal Stripe/JazzCash routes; offline methods.
- Commission calculation, provider commission lists/status, disputes, payout requests and admin processing helpers.
- Provider revenue and platform revenue/report screens.
- Coupons exist in the schema; complete consistent redemption behavior is not established.

Status: **simulated/partial**. Named gateway return routes immediately set completed/confirmed state. No real charge is established by those handlers. Payout “processing” may be status bookkeeping rather than an actual transfer. Money uses floats. Financial metrics must distinguish gross booking value, captured funds, refunds, platform fees, and provider payable balances.

## Reviews and ratings

- Reviews across property, vehicle and tour bookings; rating/title/comment, category ratings, pros/cons/photos.
- Pending-review lists, user reviews, provider replies/flags, admin moderation/removal paths.
- Service/provider aggregate rating/count updates and provider notifications.
- Review invitation/reminder-related functions.

Status: **partial**. The main review path validates booking ownership and duplicate submission, but service binding and strict post-service eligibility need enforcement. `replyToReview` does not itself enforce the provider parameter. Some helper families reference a missing `ReviewRequest` model. Upload photos are simulated.

## Chat and real-time notifications

- Conversation creation/list/detail, participants and roles, service/booking context.
- Message send/list/read/edit/delete, replies and attachment metadata.
- Unread state, last message tracking, notification badges.
- Customer/provider/admin role chat permissions and access helpers.
- Presence, typing TTL, SSE stream and reconnect/browser notification hooks.
- Mobile conversation list, message interfaces, floating/bottom sheet/public chat interfaces.
- Offline queued messages, network indicators and image compression hooks.
- Guest/public chat creation and message endpoints.

Status: **implemented/partial**. Process-local maps do not deliver across replicas. Some stream/event/client URL contracts disagree. Guest identity trusts client-supplied IDs; public creation can reuse an email account without ownership verification. Search/upload/security helper functions include stubs. Offline `File` objects cannot be persisted correctly by ordinary JSON serialization.

## Support, approvals, safety

- Support ticket creation, categorization, priority, threaded replies, assignment, status changes, escalation, satisfaction.
- Admin/provider support lists, active ticket/unread endpoints, public support widgets.
- Approval-related support tickets, additional-document requests, approval/rejection conversations.
- Response templates, broadcast records, internal notes, attachments, status actions, quick actions, SLA/automation interfaces.
- Abuse reports, blocks, flags, violations, suspend/ban helpers, moderation views.
- Chat/general audit logs with integrity-related fields and exports.

Status: **mixed**. Core ticket/message models and helpers exist. Advanced support screens reference absent models such as automation rules/executions, canned responses or support attachments. Broadcast functionality varies by handler, including a mock API response. Retain intent and rebuild coherent operations.

## Administration, reporting, content

- Role-specific user lists/detail/edit/status/verification.
- Provider and listing approval queues/history and content/service moderation.
- Booking lists by status/detail/calendar, financial dashboard, revenue/report screens.
- Analytics surfaces for activity, growth, platform, provider performance, communication quality.
- General/platform/security/notification/email settings; payment gateways, feature toggles, platform limits, maintenance schema.
- Error/activity/audit logs, health/database/system pages, backup/IP-blocking helpers.
- Job posting CRUD and public careers listing.

Status: **partial/declarative**. Many direct queries are real, but health/performance/payment charts include fabricated values and helper code references models absent from Prisma. “AI” insights often mean rule-based calculations; a model-based AI system has not been established.

## Frontend engineering features

Responsive navigation/layout, Tailwind/Radix-based controls, error/loading boundaries, lazy/progressive media, sharing, keyboard/focus/accessibility helpers, browser notifications, network/offline indicators and local booking context. Keep the useful patterns while rebuilding coherent pages and contracts. Expense components and `_toConfigure` screens are legacy artifacts, not evidence of a maintained expense-tracking product.
