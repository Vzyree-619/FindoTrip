---
project: FindoTrip
date: 2026-11-06
tags: [findotrip, planning, rewrite]
---

# Phase Ledger and Handoff

## Current state

**Phases 0–4 complete. Phase 5 started on user continuation; implementation and verification are incomplete.**

Read [[18 - Phase 4 Catalog Report]] for current behavior, verification and storage/deployment limits. [[17 - Phase 3 Identity Report]] and [[16 - Phase 2 Verification Report]] preserve the earlier handoffs. Backend `docs/identity-contract.md` and `docs/catalog-contract.md` are the implemented runbooks; compiled OpenAPI and both generated web/native DTO copies are current.

Implemented: browser/native identity and recovery, provider enrollment, three typed listing kinds/room descriptors, owned uploads/private PDFs, image normalization, durable local/configurable S3-compatible storage, revision-based review/publication, real catalog/search/detail/gallery/provider and matching web management/review forms. Date availability/quotes, inventory allocation, booking/payment/chat, OAuth/MFA, real production mail and an actual React Native app remain later work.

## Decisions and authorization

1. Original app is not live. Keep feature intent as reference; no legacy URL/schema compatibility requirement. Remove legacy implementation only after accepted replacement coverage. Its source/manifests remain untouched.
2. User requested a new Obsidian vault and detailed staged implementation plan. Stop after every phase report; user chooses the next phase. Continued messages during Phase 4 applied to finishing it, not starting Phase 5.
3. Phase 1 was source-only on a slow connection; later downloads/builds were explicitly authorized. Current tools: Rust 1.99.1, PostgreSQL 18.6, Node 24.18.0, npm 11.16.0. Phase 4 adds locked image 0.25.10/object_store 0.12.5 and codec/S3 dependencies. No mobile SDK/Docker runtime was needed.
4. User explicitly approved React Router 7 framework mode as the maintained Remix upgrade. New app uses 7.18.5; legacy Remix remains reference code.
5. Future React Native app must use the same Rust `/api/v1`, principal, permissions and decimal-string monetary contracts. Shared generated DTOs/client live in `packages/api-client`; native byte uploads use Uint8Array, with no DOM File or browser Origin requirement for protected bearer APIs. Actual device/network/storage acceptance remains future work.
6. One normalized email = one account; customer access plus approved provider capabilities. Administrator bootstrap requires an active verified account through the operations CLI; no default admin/password or public role/status assignment exists.
7. Browser session: seven-day HttpOnly host-only cookie and exact Origin/synchronizer CSRF. Native: ten-minute opaque access, fixed 30-day rotating device family. Replay revokes the family; no lost-response retry grace. Password reset/change revokes all sessions.
8. Development/test mail is captured and inspected through the CLI; production identity startup refuses that adapter. Real delivery/retention/erasure and deployment abuse tuning remain gates. No production readiness is claimed.
9. Listings publish only an approved current revision. Editing clears approval/publication. Public reads also require an active owner and approved capability. Stable room rows are soft archived. Base rates are PKR informational rates, not dated quotes.
10. Media remains owned/private until validation and appropriate publication. Local durable storage is the actual review/full-stack test adapter. S3-compatible code compiles and passes a localhost signing/byte round-trip; actual bucket/IAM/durability acceptance requires deployment credentials. Cleanup/scanning/retention and quota recovery remain deployment/operations gates.
11. Fresh/disposable PostgreSQL is used; no live MongoDB migration is required. Explicit synthetic discovery fixtures are additive, labelled, blocked in production and do not create known credentials or an administrator.
12. User explicitly requested separate backend Git initialization and local commits for both repos. Repositories are versioned on existing codex branches. No push/remote creation/deployment is authorized or performed.
13. No background continuation, reminder, worker domain job or automatic next phase is configured. Stop after this report.

## Paths and review services

- Legacy: `/Users/fidaali/FindoTrip/app`
- Web: `/Users/fidaali/FindoTrip/frontend`
- Shared client: `/Users/fidaali/FindoTrip/packages/api-client`
- Separate backend: `/Users/fidaali/Findo Trip Backend`
- Vault: `/Users/fidaali/FindoTrip/docs/FindoTrip Context Vault`
- Plan: `09 - Implementation Plan.md`; latest report: `18 - Phase 4 Catalog Report.md`
- Original audit baseline: `818d3788f3baeeb5ccb8e23c792178a7897411d3`
- Review: web `http://127.0.0.1:5174`; release API `http://127.0.0.1:4000`; project PostgreSQL port 5433/schema metadata 3.
- `/` is now the actual catalog. Earlier connection status is `/status`. Local fixtures are clearly synthetic/non-bookable. No fabricated rating or date availability is shown.
- Backend `APP_PUBLIC_ORIGIN` and frontend `WEB_PUBLIC_ORIGIN` must match exactly, including browser port. Defaults match 5174; preview on 3001 requires corresponding configuration/restart.
- Temporary acceptance servers/databases/media roots are stopped/dropped by their own harness. Ordinary review API/dev frontend/project database are left running when available. No worker/automation was left running.

## Phase status

| Phase | Scope | State |
|---|---|---|
| 0 | Analysis, vault, plan | Complete |
| 1 | Source-only foundations | Complete under revised scope |
| 2 | Install/build/runtime verification | Complete |
| 3 | Browser/native identity/provider enrollment | Complete |
| 4 | Catalog/media/discovery | Complete |
| 5 | Inventory/pricing/calendars | In progress: pricing/time primitives implemented; inventory/API/UI pending |
| 6 | Booking lifecycle | Planned |
| 7 | Payments/refunds/finance | Planned |
| 8 | Customer workspace/reviews | Planned |
| 9 | Chat/notifications/offline | Planned |
| 10 | Support/trust/automation | Planned |
| 11 | Admin/settings/reporting | Planned |
| 12 | Content/utilities/integrations | Planned; includes real mail/OAuth/MFA |
| 13 | System acceptance | Planned |
| 14 | Deployment readiness | Planned; includes real cloud/retention/abuse controls |
| 15 | Legacy removal/closeout | Planned |

## Verification summary

- **43 tests/journeys pass:** 26 backend (10 default, two schema/database, eight identity, six catalog/media) and 17 web/shared/integration (13 unit, two proxy, two real-server full-stack journeys).
- Actual tests cover all three listing kinds, foreign rooms/media and permissions, private/real stored bytes, image boundaries, revision review/publication/edit/archive, snapshot pagination/filter totals, suspension, fixtures, all earlier identity/concurrency checks and native byte transport.
- Both actual frontend modes complete identity/enrollment, native image upload, web tour creation, admin review, publication, public gallery/provider reads, unpublication and auth recovery. Backend is APP_ENV=test during those journeys; production-backend/cloud/mail acceptance is not implied.
- S3 signing/PUT/GET uses a localhost protocol fixture and synthetic keys. Real app/journeys use durable local storage. No real bucket/IAM/durability or native-device acceptance has occurred.
- Rust format/strict Clippy/debug+release builds and web lint/types/format/build/contract checks pass. Backend CI explicitly runs six catalog tests. No remote Actions run/push/deployment occurred.
- Browser verified stored catalog, Hunza + PKR filters, property room details/gallery and safe provider profile. Screenshots: `Evidence/phase-4-catalog.jpg`, `Evidence/phase-4-filtered-catalog.jpg`, `Evidence/phase-4-property-detail.jpg`.
- Machine evidence: `Inventories/phase-4-checks.json`, `Inventories/phase-4-source-manifest.json`. Full behavior/commands/limits: [[18 - Phase 4 Catalog Report]] and backend `docs/catalog-contract.md`.

## Next phase instructions

On next user authorization, read Phase 5 tasks and current contracts/report, then reinspect both worktrees and services. Define service dates, half-open ranges, timezone/DST, vehicle buffers, tour shared/private rules and authoritative quote semantics. Add canonical capacity/blocks/restrictions and deterministic locking/invariants before presenting availability. Build pricing/quote/calendar APIs and web controls together. Keep stable archived room references, native decimal-string amounts, provider ownership/visibility and server-owned permissions. Do not imply booking/payment before their phases.

Suggested continuation: **Start Phase 5.** Report actual results, commit both repositories and stop afterward.

## Local Git handoff

Backend: `codex/backend-foundation`. Web/shared/vault: `codex/web-foundation`. Phase 3 baselines were `b87286d` and `915e662`. Backend Phase 4 commit is `c6f33be13fddbc9cce4b3a40fb3b4a94fa079074`. Both Phase 4 commit IDs are reported in the final chat and `git log -1`, avoiding self-referential hashes in committed reports. No push has been performed.

## Active Phase 5 handoff

Read [[19 - Phase 5 Inventory and Pricing Decisions]] before implementation. Both worktrees were clean at the start of this phase. Domain/transaction/quote decisions and pure pricing/time primitives are implemented. Ten library tests (nine new) and strict Clippy pass. No persisted inventory, live availability, allocation, quote endpoint or web integration is claimed yet. All Phase 5 task checkboxes remain incomplete. Continue the implementation sequence in that note; do not start Phase 6 or report this phase complete.
