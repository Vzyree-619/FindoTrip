---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# Rust Architecture Decisions

Status: **encoded as uncompiled foundation source in Phase 1**; exact dependency resolution and runtime verification are deferred to Phase 2. User permits new routes and replacement architecture. No claim is made that a framework is objectively the “most famous”; choose based on project needs.

## ADR-001 — Axum on Tokio

Recommend Axum: typed request extractors/state, async handlers, Tower middleware and SSE fit this API. Actix Web is also a capable alternative, but there is no project requirement requiring a switch to it. Keep one selected framework throughout. Verify current compatible stable versions during Phase 2 verification and commit `Cargo.lock`.

Axum provides routing/state/middleware support and SSE facilities through its current feature configuration. [Axum documentation](https://docs.rs/axum/latest/axum/), [middleware documentation](https://docs.rs/axum/latest/axum/middleware/). Actix offers another established web framework implementation. [Actix documentation](https://actix.rs/docs/).

## ADR-002 — Modular monolith and worker

One Rust workspace/application with domains, HTTP handlers and repositories; worker can share domain code while running as a separate command. Avoid microservices initially. Share one database transaction across domain operations where consistency requires it.

Proposed layout:

```text
Findo Trip Backend/
  Cargo.toml
  Cargo.lock
  crates/api/src/             # router, extractors, DTOs, error mapping
  crates/domain/src/          # users, providers, catalog, inventory, pricing,
                             # bookings, payments, finance, reviews, chat,
                             # support, moderation, settings, reports
  crates/infrastructure/src/  # SQLx repos, object storage, mail, gateways
  crates/worker/src/          # outbox and scheduled job execution
  migrations/
  tests/                     # HTTP/database/adapter integration
  contracts/openapi.json
  fixtures/
  deploy/
```

Do not add abstraction crates merely to create a complicated hierarchy. Phase 1 may start with modules inside one crate and split these boundaries when they contain real code.

## ADR-003 — PostgreSQL and SQLx

Fresh relational schema with constraints, transactions, migrations and integer money. This changes the original MongoDB storage deliberately because the application is not live and no compatibility constraint was requested. MongoDB remains a fallback option if data reuse becomes a hard requirement; its official Rust driver supports transactions, but that is not a reason to retain inconsistent legacy modeling. [MongoDB Rust transaction documentation](https://www.mongodb.com/docs/drivers/rust/current/crud/transactions/).

## ADR-004 — Opaque revocable sessions

Rust owns server-side sessions persisted in PostgreSQL; store only hashed random session tokens. HttpOnly secure same-origin browser cookie, rotation at login/sensitive events, logout/revocation, origin/CSRF protection and restricted SSR forwarding. Fresh passwords use Argon2id with bounded parameters. OAuth identities use provider subject IDs and explicit verified account-linking rules. No need to reproduce old Remix cookie serialization.

Native support is now an explicit requirement. Phase 3 must implement short-lived opaque bearer access tokens plus device-scoped rotating refresh sessions, resolving to the same principal and authorization policies as browser cookies. Native apps use secure platform storage and PKCE for external OAuth. See [[15 - Web and React Native Architecture]].

## ADR-005 — REST and OpenAPI contract

`/api/v1` resources, typed DTO allowlists, consistent errors, bounded pagination/filtering and generated TypeScript client. Separate command transitions from generic row updates. API errors have `code`, safe message, field details, request ID and appropriate HTTP status. Internal models and SQL rows do not serialize directly to clients.

## ADR-006 — Domain authority

All price, allocation, permission, status transition and integration decisions happen in Rust. Remix does not directly access the database. Quote IDs and idempotency keys protect booking/payment creation. State transitions append audit/history events.

## ADR-007 — Outbox, SSE and replay

Persist domain/outbox events in the same transaction as the mutation. Workers deliver notification/email events with idempotent consumers. SSE is sufficient for initial one-way live updates; send/typing/read commands remain HTTP. Event IDs support replay or reconnect refetch with dedupe. WebSocket is an option if measured interaction requirements justify it; it is not required simply because chat exists.

Presence is ephemeral with TTL; financial/booking/message facts are durable. Redis can provide shared presence/rate limits and fanout when scaling, while database event/outbox records remain authoritative. One-process local broadcasts are acceptable only for the explicitly single-process development slice.

## ADR-008 — Real adapters and explicit test mode

Mail/payment/media/calendar adapters expose real implementations or clearly labeled test implementations. Production refuses enabled-but-misconfigured adapters. Sandbox success must originate from a verified sandbox callback, not from opening the confirmation page. Credentials are provisioned during the relevant phase.

## ADR-009 — Clean replacement and removal

New API/page routes can differ from all old routes. No alias compatibility layer or dual-write system is required. Keep old code readable until all retained feature IDs have an accepted replacement/disposition. Remove root legacy server modules/routes and unused dependencies only in the cleanup phase, preserving the context vault and source history.

## Source freshness

Framework/database primary documentation was checked on 29 October 2026 to support the recommendation. Exact dependency versions are deliberately not frozen by this planning document; resolve and lock compatible releases when Phase 2 dependency resolution starts.

## ADR-010 — maintained web framework and shared native client

The user explicitly approved React Router framework mode after the latest Remix 2 dependency tree reported advisories without compatible fixes. The new frontend pins React Router 7.18.5 and keeps SSR/loaders/forms. The legacy app remains Remix 2 source reference. [Official Remix upgrade path](https://reactrouter.com/7.18.5/upgrading/remix). A framework-neutral `packages/api-client` serves both web and future native consumers, with generated DTOs from the same Rust OpenAPI document. Browser-cookie and native bearer/refresh transports share backend authorization in Phase 3; see [[15 - Web and React Native Architecture]].
