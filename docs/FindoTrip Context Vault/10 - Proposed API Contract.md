---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, planning, rewrite]
---

# Proposed API Contract

Status: initial design outline for a **new API**, not a complete OpenAPI file. Phase 3 identity and Phase 4 catalog/media are now implemented with concrete paths/DTOs in the compiled Rust contract; see [[17 - Phase 3 Identity Report]], [[18 - Phase 4 Catalog Report]] and backend `docs/identity-contract.md` / `docs/catalog-contract.md`. The identity table below preserves the earlier proposal and is not the implementation authority. Existing route URLs may be discarded. Phase 1 defines conventions; each domain phase freezes request/response schemas before implementing handlers/client calls.

## Conventions

Base prefix `/api/v1`. HTTPS same-origin browser session. ISO timestamps; service local dates use `YYYY-MM-DD` with explicit service timezone. IDs are opaque UUID strings. To preserve `bigint` precision across JavaScript/native clients, minor-unit amounts serialize as decimal strings. Money DTO: `{ "currency": "PKR", "amount_minor": "125000" }`; percentage/rounding policy is separate. Cursor pagination with bounded limit (default 20, max 100 proposed), stable tie-break IDs and optional exact totals when query cost permits. No unbounded list/export endpoints.

Success detail: `{ "data": {...}, "request_id": "..." }`. Lists add `{ "page": {"next_cursor": "...", "has_more": true} }`. Errors: `{ "error": { "code": "INVENTORY_UNAVAILABLE", "message": "Selected dates are unavailable.", "fields": {}, "request_id": "..." } }`.

Statuses: 400 malformed request, 401 absent/expired session, 403 denied policy, 404 missing or intentionally concealed resource, 409 conflicting transition/capacity/idempotency payload, 422 invalid domain input, 429 rate limit, 503 infrastructure/adapter unavailable. No stack traces, raw SQL or gateway secrets in payloads.

Create/financial commands accept `Idempotency-Key`. Scope by authenticated actor + operation, store request fingerprint and result transactionally, expire according to domain retry needs. Duplicate same payload returns same result; mismatched payload conflicts. Message sends also use stable client message ID.

## Identity and provider enrollment

| Methods | Resource | Access/notes |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Validated identity; safe Set-Cookie lifecycle |
| GET | `/me` | Current verified session; public-safe user projection |
| PATCH | `/me/profile`, `/me/preferences` | Own account; typed fields |
| POST | `/auth/password-reset`, `/auth/password-reset/complete`, `/me/password` | Generic reset initiation; reauth for password change |
| GET, DELETE | `/me/sessions`, `/me/sessions/{id}` | Own sessions; do not expose raw token |
| GET, POST | `/auth/oauth/{provider}/start`, `/auth/oauth/{provider}/callback` | Provider-specific method/state handling defined in Phase 12 |
| POST | `/me/mfa/enroll`, `/me/mfa/verify`, `/me/mfa/disable` | Step-up/recovery policy |
| GET, PUT | `/me/provider-enrollment` | Own draft and capability profiles |
| POST | `/me/provider-enrollment/submit` | Transition draft to review |
| POST | `/admin/providers/{id}/approve`, `/request-changes`, `/reject` | Administrator, reason/history |

## Catalog and media

| Methods | Resource | Access/notes |
|---|---|---|
| GET | `/catalog/search`, `/properties`, `/vehicles`, `/tours` | Published/approved only; filters and pagination |
| GET | `/properties/{id}`, `/vehicles/{id}`, `/tours/{id}`, `/providers/{id}` | Public DTO; no bank/document/private fields |
| GET, POST | `/provider/properties`, `/provider/vehicles`, `/provider/tours` | Provider-scoped ownership/capability |
| PATCH, DELETE | `/provider/{kind}/{id}` | Typed kind routers; archive with reference policy |
| GET, POST | `/provider/properties/{id}/room-types` | Owned property |
| PATCH, DELETE | `/provider/room-types/{id}` | Own room; safe archive/delete |
| POST | `/provider/listings/{id}/submit`, `/publish`, `/unpublish` | Defined approval/publication rules |
| POST | `/media/uploads`, `/media/uploads/{id}/complete` | Authorized purpose/size/type, verify stored object |
| GET, DELETE | `/media/{id}` | Visibility/ownership checked; signed redirect/download as appropriate |

## Inventory, quotes and bookings

| Methods | Resource | Access/notes |
|---|---|---|
| GET | `/room-types/{id}/availability`, `/vehicles/{id}/availability`, `/tours/{id}/departures` | Dates/counts bounded; advisory capacity |
| PUT, POST | `/provider/room-types/{id}/calendar`, `/bulk-edit` | Own resource; atomic rules defined |
| POST/PATCH | `/provider/vehicles/{id}/blocks`, `/provider/tours/{id}/departures` | Ownership, overlap/capacity validation |
| GET, POST, PATCH, DELETE | `/provider/pricing-rules[/{id}]` | Explicit parent scope and rule type |
| POST | `/quotes` | Backend resolves service/options/amounts; expiry/version |
| POST | `/bookings` | Authenticated quote owner; idempotent hold allocation |
| GET | `/me/bookings`, `/bookings/{id}` | Customer/provider/admin projections by permission |
| POST | `/bookings/{id}/cancel` | Authorized actor/reason; policy and capacity release |
| POST | `/provider/bookings/{id}/accept`, `/reject`, `/complete`, `/no-show` | Own provider, legal transitions only |
| GET | `/provider/bookings`, `/provider/calendar` | Own provider filters/calendar |

### Quote request example

```json
{
  "service_type": "stay",
  "service_id": "property-uuid",
  "room_type_id": "room-uuid",
  "check_in": "2027-01-10",
  "check_out": "2027-01-12",
  "rooms": 1,
  "adults": 2,
  "children": 0,
  "options": []
}
```

Actual schema uses a discriminated union: stay fields cannot be mixed with vehicle/tour fields. Vehicle requests specify pickup/return instants/locations/options. Tour requests specify departure ID/participant categories. Validate ranges/capacity/age rules and bounded strings.

### Booking create example

```json
{
  "quote_id": "quote-uuid",
  "guest": { "name": "Sample Guest", "email": "sample@example.test", "phone": "+923000000000" },
  "special_requests": "Late arrival",
  "payment_choice": "online"
}
```

No `userId`, provider approval, paid flag or authoritative total is accepted. Backend derives actor/service/price/policy from session and quote. Booking response includes public number, state, payment state, price snapshot, hold expiry, permitted next actions and inventory allocation outcome.

## Payments and finance

| Methods | Resource | Access/notes |
|---|---|---|
| POST | `/bookings/{id}/checkout` | Booking customer; gateway capability/currency and idempotency |
| GET | `/bookings/{id}/payments`, `/payments/{id}` | Authorized projection |
| POST | `/webhooks/payments/{provider}` | Signature-verified raw-body route, no browser session required |
| POST | `/admin/payments/{id}/refunds` | Restricted finance permission/reason |
| POST | `/admin/payments/{id}/record-offline` | Evidence and audit; cannot fake online capture |
| GET | `/provider/earnings`, `/provider/commissions`, `/provider/payouts` | Own provider and currency-specific values |
| POST | `/provider/payouts`, `/provider/commissions/{id}/dispute` | Reserve eligible balance atomically |
| POST | `/admin/payouts/{id}/approve`, `/process`, `/reject` | Evidence/adapter and state constraints |
| GET | `/admin/finance/summary`, `/admin/finance/ledger` | Actual financial facts |

## Reviews, favorites and personal data

`GET/POST /me/favorites`; `DELETE /me/favorites/{id}`. `GET /me/review-eligible-bookings`; `GET/POST /reviews`; `PATCH/DELETE /me/reviews/{id}`. `GET /listings/{id}/reviews` uses visibility filters. `POST /provider/reviews/{id}/reply`, `POST /reviews/{id}/report` require appropriate identity and binding. `POST /me/data-export`, `GET /me/data-export/{id}`, `POST /me/deactivation` follow reauth/retention policy.

## Chat, support and events

`GET/POST /conversations`; `GET /conversations/{id}`; `GET/POST /conversations/{id}/messages`; `PATCH/DELETE /messages/{id}`; `POST /conversations/{id}/read`, `/typing`, `/archive`, `/hide`; `GET /conversations/search`. All operate on verified membership. `POST /visitor/session` and `/visitor/conversations` create scoped visitor credentials; visitor routes cannot accept a trusted arbitrary account ID.

`GET /notifications`; `POST /notifications/read`; `GET /events` (SSE). Events contain `id`, `type`, `occurred_at`, safe `data` and contract version. Proposed types: `message.created`, `message.updated`, `message.deleted`, `conversation.read`, `typing.changed`, `presence.changed`, `notification.created`, `booking.updated`, `support.ticket.updated`. Define per-user audiences and reconnect replay/refetch behavior. Every event is a hint to authorized durable state, not an alternate permission path.

`GET/POST /support/tickets`; `GET /support/tickets/{id}`; `POST /support/tickets/{id}/messages`, `/close`, `/reopen`, `/satisfaction`. Admin assignment/escalation/state and internal notes use `/admin/support/...` resources; internal data never shares a public message DTO.

## Administration and utilities

Explicit admin resources cover users/providers, listing approvals, bookings, finance, reviews/moderation/abuse, support templates/broadcasts/SLA/automation, settings/flags/templates, audit/errors/activity, reports/exports, health/jobs and job postings/content. Every command calls the same domain service invariants as non-admin flows plus explicit override policy.

Public utilities: `/utilities/weather`, `/utilities/locations`, `/utilities/exchange-rates`; public content/jobs; `POST /inquiries` with type discrimination/contact limits. ICS export is authorized and date-bounded. Reports/exports should be asynchronous with owned expiring downloads when large.

## Contract completion checklist per phase

Finalize DTO constraints/examples, authentication and ownership, response statuses, idempotency semantics, rate limits, pagination, public/private fields, event audience, external failure state, generated client and executable contract/integration tests. This outline is not permission to implement hundreds of empty endpoints returning success.

## Native client requirement

See [[15 - Web and React Native Architecture]] for direct HTTPS/bearer access, shared generated DTOs/client, mobile login/rotating refresh/logout endpoints to implement in Phase 3, device secure storage, PKCE callbacks, upload and realtime transport requirements. Existing foundation endpoints remain public; security scheme metadata does not implement authentication.
