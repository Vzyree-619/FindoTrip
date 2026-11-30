---
project: FindoTrip
tags: [findotrip, inventory]
---

# Feature Traceability

The Old state column records the legacy source audit. The Replacement column records current evidence where reconciled. For earlier phases, consult [[09 - Implementation Plan]] and [[12 - Phase Ledger and Handoff]] for verified work and open gates. Contracts and cross-cutting tests are tracked in [[10 - Proposed API Contract]] and [[11 - Validation and Acceptance]]. Source filenames identify legacy evidence.

| ID | Capability | Source evidence | Old state | Target phase | Acceptance | Replacement |
|---|---|---|---|---|---|---|
| F01 | Password auth and sessions | app/lib/auth/auth.server.ts; app/lib/session.server.ts | Partial/duplicated | 3 | Login/logout/reset and permission scenarios | Not started |
| F02 | Customer registration and profile | app/routes/register.customer.tsx; app/routes/dashboard.profile.tsx | Implemented/partial | 3 | Profile persistence and DTO redaction | Not started |
| F03 | Property provider onboarding | app/routes/onboarding.property-owner.tsx | Implemented in source | 3 | Draft → submitted → approved/request changes | Not started |
| F04 | Vehicle provider onboarding | app/routes/onboarding.vehicle-owner.tsx | Implemented in source | 3 | Identity/business requirements and access | Not started |
| F05 | Tour-guide onboarding/profile | app/routes/onboarding.tour-guide.tsx; app/routes/dashboard.guide.profile.tsx | Implemented in source | 3 | Guide professional data persists | Not started |
| F06 | Provider approval history | app/routes/admin.approvals.providers.tsx | Partial | 3 | Admin-only transitions with history | Not started |
| F07 | Property listings/details | app/routes/dashboard.provider.tsx; app/routes/accommodations.tsx | Implemented/partial | 4 | Owned CRUD/public approved listing | Not started |
| F08 | Room descriptors/CRUD | app/routes/dashboard.provider.rooms.tsx; app/components/property/RoomManagement.tsx | Implemented/partial | 4 | Room create/edit/archive/capacity fields | Not started |
| F09 | Vehicle listings/fleet | app/routes/dashboard.vehicle-owner.tsx; app/routes/vehicles/index.tsx | Implemented/partial | 4 | Provider CRUD and real catalog data | Not started |
| F10 | Tours/itinerary CRUD | app/routes/tour-guide.tours.new.tsx; app/routes/tours/index.tsx | Partial/stub creation | 4 | Persist itinerary and actual tour creation | Not started |
| F11 | Media/avatar/listing upload | app/routes/dashboard.profile.tsx; app/routes/dashboard.provider.properties.$id.edit.tsx | Mixed real storage | 4 | Stored bytes and ownership | Not started |
| F12 | Provider verification documents | app/routes/api/upload-document.tsx | Simulated/missing model | 4 | Private stored documents and admin review | Not started |
| F13 | Listing approvals/publication | app/routes/admin.approvals.services.tsx; app/routes/admin/services.tsx | Partial | 4 | Only approved published listings public | Not started |
| F14 | Search/filter/sort/pagination | app/routes/search.tsx; app/lib/search.server.ts | Partial/schema drift | 4 | Stable real filtered results | Not started |
| F15 | Home/featured/detail galleries | app/routes/_index.jsx; app/components/FeaturedTours.tsx | Implemented/partial | 4 | Real approved listings and responsive pages | Not started |
| F16 | Nightly inventory | app/routes/dashboard.provider.inventory.$roomTypeId.tsx | Competing inventory models | 5 | Single canonical room-night capacity | Not started |
| F17 | Date blocks and stay restrictions | app/lib/availability.server.ts | Implemented/partial | 5 | Min/max stay and date-boundary checks | Not started |
| F18 | Seasonal/event/custom price rules | app/lib/pricing.server.ts | Implemented/partial | 5 | Scoped deterministic quote rules | Not started |
| F19 | Stay/lead-time discounts | app/lib/pricing.server.ts; prisma/schema.prisma | Implemented/partial | 5 | Best/combinable policy and rounding | Not started |
| F20 | Calendar/bulk edits | app/components/calendar/RoomCalendar.tsx; app/routes/api.calendar.update.tsx | Partial/TODO paths | 5 | Atomic bulk calendar updates | Not started |
| F21 | Alternative date suggestions | app/lib/availability.server.ts | Implemented in source | 5 | Real bounded alternative availability | Not started |
| F22 | Stay booking/guest details | app/routes/book.property.$id.tsx | Partial/unsafe totals | 6 | Quote/hold/atomic multi-night booking | Not started |
| F23 | Rental booking/driver/insurance | app/routes/book.vehicle.$id.tsx | Partial/placeholder license | 6 | Validated real renter/options and no overlap | Not started |
| F24 | Tour booking/participants/departures | app/routes/book.tour.$id.tsx | Partial/capacity ambiguity | 6 | Seat/private departure allocation | Not started |
| F25 | Booking lifecycle/cancel/calendar cleanup | app/lib/utils/bookings.server.ts; app/lib/utils/calendar.server.ts | Implemented/partial | 6 | Legal transitions and one-time release | Not started |
| F26 | Confirmation/vouchers/history | app/routes/book.confirmation.$id.tsx; app/routes/dashboard.bookings.tsx | Implemented/partial | 6 | Backend state reflected in confirmation/history | Not started |
| F27 | Stripe checkout | app/routes/payment.stripe.$id.tsx | Simulated success | 7 | Verified sandbox charge/webhook | Not started |
| F28 | JazzCash checkout | app/routes/payment.jazzcash.$id.tsx | Simulated success | 7 | Real merchant adapter or explicit incomplete dependency | Not started |
| F29 | Offline payment methods | app/routes/book.payment.$id.tsx | Partial | 7 | Due/recorded/settled evidence states | Not started |
| F30 | Refunds/cancellation amounts | app/routes/api/booking.cancel.tsx; app/lib/utils/bookings.server.ts | Partial/legacy schema drift | 7 | Actual gateway refund and allocation release | Not started |
| F31 | Commissions/disputes/payouts | app/lib/utils/commission.server.ts; app/routes/dashboard.provider.revenue.tsx | Partial/bookkeeping | 7 | Net balance/ledger/payout idempotency | Not started |
| F32 | Customer dashboard/favorites | app/routes/dashboard.favorites.tsx; app/routes/api.wishlist-toggle.tsx | Implemented in source | 8 | Favorites and customer state survive reload | Not started |
| F33 | Reviews/category scores/photos | app/lib/reviews.server.ts; app/components/reviews/UniversalReviewForm.tsx | Partial | 8 | Own eligible booking/service binding | Not started |
| F34 | Provider review replies/flags | app/routes/dashboard.provider.reviews.tsx | Partial/ownership enforcement gaps | 8 | Own-service reply and visible aggregate rules | Not started |
| F35 | Review invites/reminders | app/lib/review-requests.server.ts; app/lib/ratings.server.ts | Partial/missing ReviewRequest | 8 | Durable correct-recipient invitations | Not started |
| F36 | Appearance/chat/privacy preferences | app/routes/dashboard.settings.appearance.tsx; app/routes/dashboard/settings/privacy.tsx | Partial/inconsistent storage | 8 | Typed settings persist and reauth for deletion | Not started |
| F37 | Account data export/deactivation | app/routes/dashboard.profile.tsx; app/routes/dashboard/settings/privacy.tsx | Partial | 8 | Authorized scoped export/retention policy | Not started |
| F38 | Private conversations/messages/read/edit | app/lib/chat.server.ts; app/routes/api.chat.messages.$id.tsx | Implemented/partial | 9 | Membership on every operation | Not started |
| F39 | Chat search/attachments | app/routes/api.chat.search.tsx; app/routes/api.chat.upload.tsx | Placeholder/partial | 9 | Search real permitted data and store attachment | Not started |
| F40 | SSE/typing/presence | app/lib/realtime.server.ts; app/lib/chat/presence.server.ts | Process-local/partial | 9 | Cleanup/reconnect/scaled audience isolation | Not started |
| F41 | Guest/public chat | app/routes/api.chat.public.create.tsx; app/routes/api.chat.public.message.tsx | Partial/identity risk | 9 | Scoped visitor sessions, no supplied-user trust | Not started |
| F42 | Offline queue/browser notifications | app/hooks/useOfflineQueue.ts; app/hooks/useBrowserNotifications.ts | Partial | 9 | Retry dedupe/SSR-safe blobs/permission UX | Not started |
| F43 | Notification inbox/delivery/preferences | app/lib/notifications.server.ts; app/lib/utils/notifications.server.ts | Implemented/duplicated | 9 | Persistent inbox plus outbox event delivery | Not started |
| F44 | Support tickets/replies/assignment/escalation | app/lib/utils/support.server.ts | Implemented/partial | 10 | Real ticket lifecycle and actor checks | Not started |
| F45 | Approval support/document requests | app/lib/utils/approval-support.server.ts | Implemented/partial | 10 | Context-linked decisions and notifications | Not started |
| F46 | Internal notes/templates/attachments | app/routes/admin.support.internal-notes.tsx; app/routes/admin.support.canned-responses.tsx | Partial/schema drift | 10 | Private notes and real template/attachment model | Not started |
| F47 | Support broadcasts/SLA/automation | app/routes/admin.support.automation.tsx; app/routes/admin.support.sla-tracking.tsx; app/routes/admin/broadcast.tsx | Mixed partial/stub/schema drift | 10 | Real bounded scheduled execution and delivery | Not started |
| F48 | Blocking/reports/flags/suspension/ban | app/lib/utils/abuse-prevention.server.ts | Implemented/partial | 10 | Enforced account/member state plus history | Not started |
| F49 | Review/chat/listing moderation/audit | app/routes/admin.content.moderation.tsx; app/lib/utils/audit-logging.server.ts | Implemented/partial | 10 | Authorized action history and private exports | Not started |
| F50 | Admin user/service/booking management | app/routes/admin.users.all.tsx; app/routes/admin.bookings.all.tsx | Implemented/partial | 11 | Unified admin commands reuse domain invariants | Not started |
| F51 | Settings/flags/limits/maintenance/gateways | app/routes/admin.settings.platform.tsx; prisma/schema.prisma | Partial/declarative | 11 | Validated configuration actually controls behavior | Not started |
| F52 | Finance/growth/platform/provider reports | app/routes/admin.reports.tsx; app/lib/utils/performance-scoring.server.ts | Mixed real/mock | 11 | Metrics reconcile to persisted facts | Not started |
| F53 | System health/errors/database/backups/IP controls | app/routes/admin.system.health.tsx; app/lib/admin.server.ts | Partial/schema drift/mock | 11 | Honest telemetry and real operator workflows | Not started |
| F54 | Jobs/careers | app/routes/admin.jobs.tsx; app/routes/careers.tsx | Implemented in source | 12 | Published jobs/expiry/contact workflow | Verified with external application links and terminal archival. |
| F55 | Contact/partner/feedback/issues | app/routes/contact.tsx; app/routes/partners.tsx; app/routes/report.tsx | Mixed logging/partial | 12 | Stored inquiry with honest delivery | Stored submissions, administrator triage, and queued alerts verified with PostgreSQL and a local HTTP mail fixture. Live email delivery remains open. |
| F56 | Weather/geocoding/currency | app/routes/weather.tsx; app/routes/api.weather.suggestions.tsx; app/routes/api.currency.rates.tsx | HTTP adapters/fallbacks | 12 | Cached bounded fetch and freshness | Weather for six destinations and a dated PKR currency estimator verified. Configured geocoding verified with a fixture. Live provider acceptance open. |
| F57 | Calendar ICS and external sync | app/lib/utils/calendar.server.ts | ICS helper/external sync stub | 12 | Valid ICS; real sync or accepted deferral | Booking ICS verified in both PostgreSQL-backed web modes. Google and Outlook sync is deferred in P12-05. |
| F58 | Google/Facebook OAuth | app/lib/auth/auth-strategies.server.ts | Partial/unverified API compatibility | 12 | Verified provider flow and safe linking | Google and Facebook callback, linking, collision handling, and browser enrollment with local email verification pass loopback and PostgreSQL tests. Live provider and verification-email delivery remain open. |
| F59 | MFA/lockout/recovery | prisma/schema.prisma; app/routes/admin.settings.security.tsx | Declared/partial | 12 | Actual challenges/recovery/lockout if retained | Authenticator enrollment, password and social challenges, attempt limits, and recovery management verified with PostgreSQL and web proxy acceptance. Deployment needs a shared MFA encryption key. |
| F60 | Coupons/promotions/subscriptions | prisma/schema.prisma; app/components/features/home/SubscriptionForm.jsx | Declared/partial | 12 | Real redemption/consent or agreed deferral | Promotion quote, hold, submission, and administration verified with PostgreSQL. Account opt-in and opt-out persist in both web modes. A future mailing program requires consent-aware eligibility and persistent unsubscribe. |
| F61 | Legal/help/travel info/SEO | app/routes/privacy.tsx; app/routes/help.tsx; app/routes/sitemap[.]xml.tsx | Content implemented, route manifest unverified | 12 | Valid new page routes/metadata and content | About, Help, Accessibility, Travel Tips, Press, Team, Investor Inquiries, privacy tools, and browser storage pages are versioned and discoverable. Terms and formal privacy policy remain open. |
| F62 | Responsive/accessibility/network UI | app/hooks/useAccessibility.ts; app/components/layout/MobileNavigation.tsx | Implemented/partial | 13 | Verified keyboard/mobile/SSR journeys | Not started |
| F63 | Build/deploy/monitor/restore | Jenkinsfile; scripts/dev-mongo-compose.yml | Partial/nonblocking tests | 14 | Independent images, blocking CI, demonstrated restore | Not started |
| F64 | Legacy expense/experimental/debug surfaces | app/components/features/expenses; app/routes/_toConfigure; app/routes/admin-test-login.tsx | Legacy/development artifacts | 15 | Removed after replacement coverage; no feature parity assumed | Not started |
| F65 | AI/SMS/crypto/white-label claims | FEATURES.md; README.md | Documentation/schema intent, not established | 12 | Explicitly scoped real capability or user-approved deferral/removal | Needs a product disposition. The individual claims and their scope are recorded below. |

## Declared integrations awaiting a product disposition

| Capability | Current evidence and scope decision needed |
|---|---|
| AI recommendations or personalization | The legacy feature list describes personalized recommendations, dynamic pricing, and demand forecasting. The current app has deterministic inventory and pricing rules. An AI feature needs a named workflow, input data, and measurable acceptance. |
| SMS | The legacy feature list describes text notifications. Current acceptance covers the notification inbox and email outbox. SMS needs a provider, supported message types, consent and opt-out behavior, and delivery acceptance. |
| Crypto payments | Checkout acceptance covers PKR booking totals, offline payment records, and the separately tracked Stripe path. Crypto would need explicit merchant, currency, settlement, and refund scope. |
| White-label branding and external platforms | The legacy list describes custom branding and partner integrations. Current web acceptance covers a single FindoTrip deployment. A retained integration needs a named partner or tenant, authentication and data boundaries, and a real acceptance environment. |

These entries remain open under P12-09 pending a product decision. The legacy feature list records claims from the prior application. The phase ledger tracks what can be used and verified in the replacement.

## Coverage policy

A source path is evidence of intent/behavior, not automatic proof of runtime success. Preserve substantive features; redesign duplicates; remove obsolete experiment/debug surfaces after replacement. Advanced documentation-only claims need a defined requirement and user-agreed disposition. A deferred integration must stay visibly deferred in the ledger, not be marked complete through a test adapter.

## New requirement M01 — future React Native client

Added by the user during Phase 2. Source: `packages/api-client`, direct Rust foundation HTTP test, and [[15 - Web and React Native Architecture]]. Foundation transport is shared and has native bearer-header tests; backend native login/refresh/revocation is required in P03-02/P03-03/P03-09. Device builds, OAuth callback integration, secure storage, uploads, push and real native realtime behavior are validated when the native app is created. This new requirement supplements the 65 legacy feature groups rather than claiming they already had native support.
