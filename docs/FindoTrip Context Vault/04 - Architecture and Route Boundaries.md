---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# Architecture and Route Boundaries

See [[33 - Web Architecture and Delivery]] for the running architecture and route responsibilities. This note describes the original audit and design proposal.

## Original architecture

```mermaid
flowchart LR
 B[Browser React UI] --> R[Remix loaders and actions]
 R --> H[Server helpers]
 R --> P[Prisma client]
 H --> P
 P --> M[(MongoDB)]
 R --> X[Cloudinary / local files / external HTTP]
 H --> S[Process-local SSE, presence, typing]
 S --> B
```

Business logic lives both in route handlers and server helpers. Route modules mix JSX, session authorization, raw database queries, pricing, payments, storage, notifications and side effects. Parallel helper families exist for bookings, notifications, ratings, chat and auth. Legacy JS and TS files sometimes share the same base import name.

## Candidate route families

| Family | Responsibility |
|---|---|
| `_index`, accommodations, property/stays/rooms variants | Marketing/catalog/property and room details |
| vehicles, vehicle, car_rentals | Rentals/catalog/legacy variants |
| tours, tour, guides | Tours/catalog/guide information |
| login/register/auth/onboarding/password/logout | Identity and role enrollment |
| book/booking/payment | All three checkout flows and older alternatives |
| dashboard | Customer profile/bookings/favorites/reviews/messages/settings |
| dashboard.provider | Property listings/rooms/inventory/calendar/revenue |
| dashboard.vehicle-owner | Vehicle management |
| dashboard.guide and tour-guide | Guide tours/profile/bookings/schedule/reviews |
| api.chat and chat-* | Conversation/message/read/edit/search/upload/presence/streams/public chat |
| api.calendar / availability / properties | Room data and date controls |
| api nested booking/search/messages/support | Legacy endpoints and support operations |
| admin users/approvals/services/bookings | Marketplace management |
| admin support/reviews/content/moderation | Support and trust |
| admin financial/analytics/reports | Business reporting |
| admin settings/system/security/audit/jobs | Operational/configuration/editorial management |
| weather/currency and public information | External utility and informational experiences |
| test/debug/session/admin-simple/_toConfigure | Development or older experimental surfaces |

The full source-by-source inventory is [[Inventories/Route Inventory]]. Remix v2 convention does not make every arbitrary nested route directory active. Flat/nested duplicates and broken imports need a manifest/build to resolve. Because the user allows a clean rewrite, this ambiguity is evidence to simplify, not a requirement to preserve aliases.

## Target architecture

```mermaid
flowchart LR
 U[Browser] --> G[Same-origin reverse proxy]
 G -->|Pages| F[Separate Remix frontend]
 G -->|/api/v1 and SSE| A[Axum Rust API]
 F -->|SSR and form transport| A
 A --> D[Domain services]
 D --> DB[(PostgreSQL)]
 D --> O[Transactional outbox]
 O --> W[Rust worker]
 W --> I[Email / payments / media adapters]
 W --> E[Event delivery]
 E --> U
```

One modular Rust application, one worker entry point, one separate Remix application. No microservice network between each feature. Modules isolate responsibilities internally and can split later only when operational evidence supports it.

### Rust owns

Identity/session lifecycle, ownership/roles, database access/migrations, profile/provider/listing workflows, inventory, quotes/pricing, booking transitions, payment/refund verification, accounting/payouts, chat/support/moderation, media authorization, notifications, administration, reports, background tasks, integration retries and audit.

### Remix owns

Page URLs/layouts, SSR and metadata, accessible forms and client interaction, input hints, loading/error states, browser media previews, presentation filters, chat views, event reconnection UI, and calls to the generated/typed API client.

Remix can keep loaders/actions as thin transport/render adapters. It must not retain Prisma, database secrets, gateway secrets, business authorization, or authoritative price calculations. Browser previews may estimate/display a value, but cannot create authoritative quotes.

### Separate apps, shared contract

Backend destination: `/Users/fidaali/Findo Trip Backend`. Frontend source: `/Users/fidaali/FindoTrip/frontend` (created in Phase 1; runtime verification pending Phase 2). The old root remains the reference until replacement is ready; new frontend must not inherit the old root's `app/routes` or Prisma build inputs.

Generate API types from the backend OpenAPI document. Publish/export versioned contract snapshots into the frontend; no importing Rust source or backend database types into Remix. Pin a contract revision and check generated output in CI. One command per app starts it; combined local compose/dev instructions describe both.

### Session transport

Browser sees one origin: `/api/v1/*` routes to Rust, everything else to Remix. Axum issues a host-only secure HttpOnly cookie; frontend SSR forwards the incoming cookie only to a fixed trusted backend origin. If Remix form actions relay login/logout, propagate backend `Set-Cookie` headers correctly, preserving multiple cookies, and use a safe relative redirect. Do not accept arbitrary backend URLs from user input.

Protect unsafe methods with origin/CSRF checks; same-site cookie settings are an additional layer. Development ports use an explicit proxy arrangement; do not rely on permissive credentialed CORS. API returns JSON errors; Remix decides page redirects/rendering. Backend identity is established by validated session lookup, never a forwarded `userId` header from the browser.
