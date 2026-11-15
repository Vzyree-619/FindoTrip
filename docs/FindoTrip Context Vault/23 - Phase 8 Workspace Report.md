# Phase 8 customer workspace and reviews

Implemented 15 November 2026. The React Router workspace now reads and writes real customer, provider, and moderation data through the versioned Rust API. Phase 8 uses confirmed booking status and receipt facts from the existing local booking and payment modules. The separate Phase 7 Stripe sandbox check remains open.

## Customer workflow

Customers can save stays, vehicles and tours, remove favorites, filter booking history by date and status, view the payment record, and print a voucher for confirmed or completed bookings. Favorites persist across sessions and unavailable listings are labeled without exposing unpublished details. Workspace appearance, review reminder, chat notification and public review privacy choices persist as typed preferences. Profile updates preserve these choices. The web applies the saved appearance across reloads.

## Reviews and trust

An ended, completed booking can produce one review, written by its customer. Booking and service identities are taken from the persisted booking. Three 1–5 scores measure quality, communication and value. The author may edit for 30 days or withdraw permanently. Review photos use owned JPEG or PNG uploads, stripped and normalized by the existing image path. Public review identity uses an independent ID rather than the private booking reference.

The assigned provider can reply if still authorized for the service. Other users can report a public review, and an administrator can hide or restore with a reason. Review content, photos, catalog rating filters, numeric ratings and counts share one visibility rule. Hidden, withdrawn and inactive-author reviews disappear immediately from public views. No saved average needs a repair job.

Completed bookings enqueue an in-app invitation for the customer. Delivery checks active account status, opt-in and whether a review already exists. A seven-day reminder can follow once. The worker claims due rows and persists delivery progress atomically. The chat preference is persisted for Phase 9.

## Privacy and operations

The export endpoint requires the current password and streams a no-store attachment with the account's profile/preferences, own booking snapshots, favorites, authored reviews and payment summaries. There is no reusable download link. Deactivation revokes sessions. Deletion requests are durable and wait for retention review. They preserve booking, finance and audit evidence until an approved deletion process acts on them.

Schema 7 adds the workspace tables and review visibility views. Start the API and worker after migrating. The [backend workspace contract](</Users/fidaali/Findo Trip Backend/docs/workspace-contract.md>) records endpoint behavior, limits, retention and actions. The generated TypeScript copies are shared by React Router and future React Native clients.

## Verification coverage

The isolated PostgreSQL suite races duplicate reviews, rejects future/cancelled and cross-customer submissions, scopes replies, runs the full photo upload and moderation visibility flow, verifies catalog aggregates, exercises invitation/reminder idempotency, reloads settings and checks password-protected export and deletion deduplication. Both frontend modes exercise saving favorites, appearance on reload, the private JSON export, deletion request, booking filters and the confirmation voucher against a real local API.

63 checks and journeys passed (44 backend, 19 frontend/shared). The local API is ready on schema 7, the worker is running, and both generated clients match compiled OpenAPI. See `Inventories/phase-8-checks.json`.
