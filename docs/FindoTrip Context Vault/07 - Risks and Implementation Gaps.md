---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# Risks and Implementation Gaps

These are source findings to guide the rewrite. They are not claims of a publicly exposed live vulnerability; the user says the project is not live. Candidate route registration still needs runtime confirmation.

| Priority | Finding and evidence | Required rewrite response |
|---|---|---|
| Critical | `payment.stripe.$id.tsx` and `payment.jazzcash.$id.tsx` mutate paid/confirmed state in GET loaders without gateway verification | All verified payment transitions in Rust via trusted provider evidence; GET remains read-only |
| Critical | `book.property.$id.tsx` action parses `roomRate`, totals, fees and tax from form and persists them | Server-authoritative quotes and stored price snapshots |
| Critical | Room availability helper uses global `prisma` inside a transaction callback; read/check then insert is not allocation locking. Vehicle and tour paths also separate checks/writes | Canonical transactional capacity allocation; concurrency tests |
| Critical | `api.chat.public.message.tsx` trusts supplied `guestUserId` after membership lookup; public create identifies/reuses account by typed email | Scoped visitor sessions; no email-only account impersonation |
| High | `admin-test-login.tsx` loader returns admin object including `password: true` without a guard in the handler | Exclude debug surfaces; public DTO allowlists |
| High | `api/seed-stays.tsx` defaults seed token to `dev`, writes fixtures and raw password string | Seeds are explicit dev CLI, inaccessible through production HTTP |
| High | `auth.server.ts`, `session.server.ts`, old JS auth each define sessions; TS uses fallback session secret | Single Rust session system, mandatory production secrets, inactive-user enforcement |
| High | `ADMIN`/`CAR_PROVIDER` old roles conflict with current enum; login helper does not itself reject inactive users | Centralized permission matrix and account-state checks |
| High | `api/booking.*`, old admin helpers and search code reference absent models/fields | Rebuild against one new schema and contract; reject stale compatibility code |
| High | `RoomInventoryDaily` and `RoomAvailability` disagree on inventory source; nightly unique constraint absent on former | One canonical room-night table and invariant |
| High | Event/seasonal room pricing matches `roomTypeId: null` without always scoping property | Scope every pricing rule by provider/property/listing |
| High | `reviews.server.ts`: reply helper ignores provider identity for enforcement; service matching/eligibility must be enforced | Own-booking/own-service checks, unique constraints, trusted aggregate filtering |
| High | Chat unread counters and counts are read/modify/write JSON data; no shared transaction around every side effect | Atomic writes/receipts, message dedupe, outbox |
| High | `chat-security.server.ts` calls base64 “encryption”; file/scan/block/log checks include placeholders | Remove misleading security claims; real bounded validation/storage and appropriate key management |
| High | Document/review/chat upload handlers can return URLs without storing data; document endpoint references absent `serviceRequest` | Real storage completion + metadata transaction and cleanup |
| High | `dashboard/settings/privacy.tsx` chat data deletion skips password verification TODO | Reauthentication for sensitive operations; domain retention rules |
| High | Email send function logs and returns success; provider review email uses example recipient | Real delivery adapter and correct recipient resolution |
| High | Float amounts, commission/net earning ambiguity, status-only payouts | Integer money, ledger definitions, transfer evidence |
| Medium | Tour new action is mock with `const formData = await formData(request)` | Tested tour CRUD and explicit departure capacity |
| Medium | Chat search throws placeholder error; `sendChatNotification` includes stub; client event/URL mismatches | Stable event/API schemas and end-to-end flows |
| Medium | SSE, typing and presence use local maps; cleanup in `ReadableStream.start` is returned rather than wired into cancel | Proper disconnect lifecycle, bounded queues, replica-safe event strategy |
| Medium | Offline queue initializes from browser `navigator` and JSON serializes `File[]` | SSR-safe initialization and IndexedDB/explicit attachment resend strategy |
| Medium | Weather/currency/search/catalog fallback/random UI can look authoritative | Deterministic data provenance and explicit stale/empty/error states |
| Medium | SLA/automation/settings/backup/IP screen code references missing models; health/reports use mocks | New coherent persistence and honest operations/reporting |
| Medium | Preferences action in `dashboard.profile.tsx` can return success without saving | Persist typed preferences and verify reload |
| Medium | Contact form logs submission; feedback/partner flows need actual delivery/persistence | Store inquiry then queue delivery with spam controls |
| Medium | Calendar external sync returns true as placeholder | Disable until real integration is implemented/tested |
| Medium | CI suppresses test failures; many tests verify mocked Prisma calls instead of real handlers | Meaningful domain/database/integration/browser tests with blocking CI |
| Medium | Legacy JS `input.server.js` has duplicated `getCarData` export and logs database URL | Remove stale module; no secrets in logs |

## Interpretation and prioritization

The rewrite does not need to repair every old route first. Preserve evidence, design the clean boundary, and implement the business behavior in tested domain services. Security, money and inventory invariants are initial domain requirements rather than a separate final hardening checklist.

Expanded source markers are in [[Inventories/Gap Evidence]], and unknown delegates are listed in [[Inventories/Schema Drift]]. A grep marker is not proof of an active bug; the table above is based on inspected code paths. Dynamic field mismatches still need compiler/runtime checks when optionally running the legacy baseline in Phase 2.
