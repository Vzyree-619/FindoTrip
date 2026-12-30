---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# FindoTrip — Context Wall

> [!abstract] Purpose
> This vault is the source reference and execution plan for rebuilding FindoTrip as a separate **Rust backend and web frontend** (React Router framework mode, the user-approved Remix upgrade). The old project is a feature reference. It is not live, its URLs and database schema are not compatibility requirements, and its code may be replaced after the replacement passes its phase gates.

## Active work · 30 December 2026

The web app, portable client and Rust API are already running together locally. Start with [[33 - Web Architecture and Delivery]] for the current scope and sequence. [[34 - Web Interface Guide]] maps navigation and screen states, and [[35 - Web Verification]] records measured results and gaps. [[32 - Web Workflow Guide]] explains how to use the product. The October snapshot below describes the original project.

| Decision | Current reference |
| --- | --- |
| Which repositories should I run? | [Website](../../frontend/README.md), [shared client](../../packages/api-client/README.md) and [Rust service](https://github.com/Vzyree-619/findotrip-backend). GitHub branches are `revamp` and `main`. |
| What should the experience look like? | [[34 - Web Interface Guide]] includes desktop, mobile, dark appearance, forms, navigation, permissions, colors, symbols and every route family. |
| How does a provider list a service? | Open the [[34 - Web Interface Guide#Listing editor]] for a [property draft](Evidence/Web-2026-12-30/editor-property.png), room rates, vehicle documents, mobile layout and review states. |
| Which requests need a decision? | Staff can open [Provider responses](Evidence/Web-2026-12-30/provider-responses.png) from Reports. Providers can open [Listing performance](Evidence/Web-2026-12-30/listing-performance.png) from Performance. See [[34 - Web Interface Guide#Provider responses and listing performance]]. |
| Which numbers can we trust? | [[35 - Web Verification]] separates measured results and synthetic fixtures from open production work. |
| What should we build next? | [[12 - Phase Ledger and Handoff]], [[09 - Implementation Plan]] and [[13 - Feature Traceability]]. |
| How should we release or roll back? | [Operator runbook](../../deploy/RUNBOOK.md) and [[31 - Deployment Packaging and TLS]]. |

## Start here

- [[01 - Scope and Evidence]] — audit scope, counts, confidence, environment, and limitations.
- [[02 - Functionality Breakdown]] — user roles, domains, actual capabilities, and incomplete features.
- [[03 - User Journeys and Business Rules]] — workflows and rules to settle before implementation.
- [[04 - Architecture and Route Boundaries]] — present architecture and clean target boundary.
- [[05 - Data Model and Database Design]] — current entities and proposed relational design.
- [[06 - Integrations and Operations]] — payments, media, email, external utilities, deployment.
- [[07 - Risks and Implementation Gaps]] — evidence-backed defects and capabilities not yet real.
- [[08 - Rust Architecture Decisions]] — recommended framework, storage, sessions, events, contracts.
- [[09 - Implementation Plan]] — ordered phases, granular tasks, deliverables, dependencies, gates.
- [[10 - Proposed API Contract]] — new API resource map, permissions, DTOs, errors, events.
- [[11 - Validation and Acceptance]] — acceptance scenarios and verification strategy.
- [[12 - Phase Ledger and Handoff]] — phase status, next instruction, handoff, decisions.
- [[18 - Phase 4 Catalog Report]] — original catalog and discovery handoff.
- [[17 - Phase 3 Identity Report]] — accounts/native authentication and provider enrollment snapshot.
- [[16 - Phase 2 Verification Report]] — foundation installation/runtime verification snapshot.
- [[15 - Web and React Native Architecture]] — shared API/client and the native authentication contract.
- [[14 - Phase 1 Source Report]] — source delivered, actual checks and deferred runtime verification.
- [[13 - Feature Traceability]] — feature IDs mapped to source, phases, and acceptance.
- [[Context Wall.canvas|Visual context wall]] — navigable Obsidian canvas.

## Historical snapshot — 29 October 2026, Asia/Karachi

| Item | Finding |
|---|---|
| Source checkout | `/Users/fidaali/FindoTrip` |
| Backend destination | `/Users/fidaali/Findo Trip Backend` — empty at inspection |
| Baseline commit | `818d3788f3baeeb5ccb8e23c792178a7897411d3` |
| Legacy application source | 466 files, 149,952 lines scanned |
| Candidate route source files | 286; 250 export loaders; 129 export actions |
| React component files | 117 |
| Current schema | MongoDB / Prisma; 62 active models, 22 enums, 3,118 schema lines |
| Current stack | Remix 2 / React 18 / TypeScript / Tailwind / Prisma 6 |
| Verified target foundation | Axum + Tokio + PostgreSQL + SQLx; React Router framework web app; shared native-compatible API client |
| Current stage | Phases 3–9 locally verified; later feature, acceptance and deployment work remains open. Resume from the Phase Ledger below. |

Counts are source inventory counts, not proof that 286 URLs register or that every page works. The schema excludes the commented legacy `ChatMessage` model. That original static audit did not verify a live database/browser journey/payment gateway/deployment. Later rewrite reports record actual local API/database/browser checks; no payment gateway or production deployment is claimed.

## What the product actually is

A travel marketplace centered on Pakistan, with accommodations, vehicle rentals, and guided tours. Customers browse and book, providers manage listings and operations, and super administrators approve providers/listings and manage support, finance, moderation, reporting, and platform settings. Room inventory and date pricing are a significant part of the product, as are chat and support. The feature surface is much larger than a booking landing page.

## What the code does not prove

Payment success is simulated in the named Stripe/JazzCash return handlers. Email delivery logs content instead of sending it. Several upload handlers return URLs without storing bytes. Advanced administration includes source/schema drift and mocked measurements. Presence and real-time delivery are process-local. Documentation labels such as “production-ready” are not acceptance evidence.

## Execution update — slow connection

At the user’s earlier request, large installations/builds were deferred. They were authorized and completed in Phase 2, together with the approved web-framework upgrade and shared native client architecture. Phase 1 now delivers foundation **source only**; a new Phase 2 installs dependencies, generates contracts/lockfiles and verifies the apps. Later feature phases shift up by one (identity is Phase 3). There are now 128 implementation tasks across 15 phases. The Phase 1 bootstrap contract/types have now been replaced by compiled exports and generated output. See [[14 - Phase 1 Source Report]] and [[12 - Phase Ledger and Handoff]].

## Rewrite policy

1. Preserve feature intent and useful visual/interaction patterns.
2. Design new routes, contracts, database tables, and domain services freely.
3. Keep all persistence, permissions, pricing, booking allocation, and integrations in Rust.
4. Keep the user-approved React Router framework frontend for rendering, routes, forms, browser behavior and thin API transport.
5. Build and validate bounded changes; record phase and task acceptance separately.
6. After verified work, update the vault and commit locally, then continue the next independent task without waiting for another message. This reflects the user’s later standing instruction.
7. Remove superseded code only after its replacement is accepted and the source reference is preserved.

## Inventories

- [[Inventories/Route Inventory]] — every candidate route file, exports, inputs, action cases, guards, database calls, dependencies.
- [[Inventories/Module Inventory]] — server helpers, hooks, models, and context exports.
- [[Inventories/Data Dictionary]] — every active schema model/enum, fields, defaults, relations, indexes.
- [[Inventories/Schema Drift]] — database delegates referenced in code but absent from the schema.
- [[Inventories/Gap Evidence]] — TODO, simulation, and random-data source markers.
- [[Inventories/Frontend Inventory]] — UI components, hooks, context, browser request paths.
- [[Inventories/Repository and Test Inventory]] — documentation, infrastructure, scripts, tests, source coverage.

Machine-readable evidence: `Inventories/source-index.json`, `Inventories/census.json`, and `Inventories/repository-index.json`. These support future phase work; they are not a replacement for reviewing implementation behavior.

## Current execution — 2 November 2026

Phase 3 implements browser sessions/CSRF, native opaque login/refresh/replay revocation, verification/reset, profiles/preferences, session management and three provider-enrollment/admin decision flows. The shared client and generated contracts serve web and future native UI. All 34 backend/web/integration tests pass; see [[17 - Phase 3 Identity Report]] for evidence and limits. Production real-mail/retention and actual mobile device builds remain explicit later gates. Both repositories received local commits. This is a historical checkpoint; consult the latest ledger to resume.

## Current execution — 6 November 2026

Phase 4 adds typed provider listings/room descriptors, revision-specific review/publication, owned private uploads and actual stored images/documents, durable local and configurable S3-compatible storage, public search/detail/gallery/provider pages and matching management/review forms. All 43 backend/web/integration tests pass. The S3 adapter is protocol-tested locally; actual cloud bucket/IAM acceptance remains a deployment gate. Clearly labelled fixtures are synthetic, with no date availability, reviews or bookings. See [[18 - Phase 4 Catalog Report]]. This is a historical checkpoint; consult the latest ledger to resume.

## Latest completed phase

[[21 - Phase 6 Booking Report]] — property, vehicle and tour booking holds, checkout, lifecycle, refund entitlement and notifications.

[[20 - Phase 5 Verification Report]] — inventory, schedules, pricing, quotes, calendars and date search.

## Phase 7 finance

[[22 - Phase 7 Finance Report]] records the local payment, refund and provider finance implementation and the remaining sandbox acceptance gate.

## Phase 8 customer workspace

[[23 - Phase 8 Workspace Report]] records favorites, booking vouchers, reviews and ratings, preferences, and privacy requests.

## Phase 9 messaging

[[24 - Phase 9 Messaging Report]] records private booking chat, live updates, offline retries and visitor support.

## Phase 10 support tickets

[[25 - Phase 10 Support Handoff]] captures the verified ticket workflow and the next operations tasks.

## Phase 11 administration

[[26 - Phase 11 Administration Handoff]] records verified account management, listing and room moderation, and the booking queue, calendar, booking pause and hold duration, initial reporting, CSV export, worker health and queue visibility, audit history, and request diagnostics, with the remaining administration tasks.

## Phase 12 content and utilities

[[27 - Phase 12 Content and Utilities Handoff]] records the booking calendar export, public information pages, careers, inquiry triage, and acceptance coverage.

## Phase 13 acceptance

[[11 - Validation and Acceptance]] records the public keyboard navigation checks and remaining acceptance gates.

## Phase 14 deployment and recovery

[[28 - Phase 14 Recovery Rehearsal]] records the verified PostgreSQL recovery procedure and the remaining staging checks.

## Phase 15 clean checkout

[[29 - Phase 15 Clean Checkout]] records the legacy reference and an independent build and smoke test of both replacement checkouts.

## Account and inquiry email

[[30 - Mail Delivery and Recovery]] records the queue, worker, local recovery tests, and remaining production acceptance.

## Deployment packaging and TLS

[[31 - Deployment Packaging and TLS]] tracks the separate image definitions, private rehearsal network, trusted local HTTPS, and outstanding hosted staging checks.

## Web workflows

[[32 - Web Workflow Guide]] describes traveler, provider and staff entry points, plus connection and delivery troubleshooting.

Browser response header hardening and verification are recorded in [[11 - Validation and Acceptance]]. This does not close the broader security or hosted deployment gates.

Support queue triage now includes category, priority and authenticated staff assignment filters, with matching web controls and filtered pagination. See [[25 - Phase 10 Support Handoff]] for checks and remaining Phase 10 work.
