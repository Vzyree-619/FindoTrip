---
project: FindoTrip
date: 2026-11-06
tags: [findotrip, catalog, media, implementation, verification]
---

# Phase 4 — Catalog, listing lifecycle, media and discovery

**Phase 4 complete. Stop before Phase 5 until the user authorizes it.** Work started under the 5 November continuation and was completed under the 6 November 2026 client date, Asia/Karachi. Later “continue” messages continued the active phase; they did not start inventory/pricing work.

Read [[12 - Phase Ledger and Handoff]], [[09 - Implementation Plan]], [[17 - Phase 3 Identity Report]] and the backend's `/Users/fidaali/Findo Trip Backend/docs/catalog-contract.md`. The backend contract contains the complete implemented endpoint table, validation limits, storage configuration, state/price policies and reproduction commands. OpenAPI and both generated web/native schema copies are current.

## Task results

| Task | Delivered result |
|---|---|
| P04-01 | Additive schema-3 migration: common listings, provider ownership, separate typed property/vehicle/tour details, stable room IDs with archival, attachment relations, media state and public visibility view |
| P04-02 | Property creation/read/replacement/archive with public location, type, facilities, policies, check-in/out, room capacity/units/beds and initial room rates |
| P04-03 | Vehicle specifications, day/hour pricing basis, location, driver/insurance/deposit policies, licence requirements and private credential metadata/reference |
| P04-04 | Tour duration, languages, itinerary, inclusions/exclusions, requirements, shared/private group policy, capacity, meeting point and media |
| P04-05 | Owned upload initiation/raw bytes/completion; real stored objects; size/hash/type checks; image decode/normalization/thumbnails; private PDF attachments; durable local adapter and configurable S3-compatible adapter |
| P04-06 | Revision-specific submission/review/approval/rejection/request-changes, owner publish/unpublish/archive, audit history, no self-review or cross-owner mutation |
| P04-07 | Public-only search/detail/provider APIs, text/location/type/provider/facility/price/rating filters, stable sorting, numbered bounded pagination and exact snapshot totals |
| P04-08 | New public home/catalog/detail/gallery/provider screens, management forms for all three kinds, room add/remove controls, upload flow and admin listing review; honest empty/denied/error states |
| P04-09 | Explicit additive synthetic discovery fixtures; six isolated PostgreSQL catalog/media tests, local S3 protocol check, native byte-client checks and both real-server frontend journeys |

## Core design decisions

The Phase 3 identity principal is reused. Customer access is unchanged; only a currently approved capability may create/change its kind. Admin permission allows review of other providers' submitted listings, not general cross-owner edits or self-approval. Rust validates all submitted fields, kind/capability, room IDs and media ownership; frontend navigation is not a security boundary.

Listing identity and kind are immutable. Every full edit requires the current `expected_revision`, increments it, clears approval/publication and returns the listing to draft. Submitted and archived listings cannot be replaced. Approval refers to an exact revision; publication is a separate owner action. Therefore an approved title/photo/policy cannot silently be replaced in a live public listing.

```mermaid
flowchart LR
    A[Approved provider capability] --> D[Typed draft listing]
    D --> S[Submit current revision with owned completed image]
    S --> R[Admin review of another provider]
    R --> C[Changes requested / rejected]
    C --> D
    R --> AP[Approved revision]
    AP --> P[Owner publishes]
    P --> U[Owner unpublishes]
    U --> P
    P --> E[Edit creates new draft revision]
    E --> S
    P --> AR[Soft archive]
```

Public data comes from `published_listings`: approved current revision + published flag + active owner + approved current capability. Suspended/deactivated owners and removed capabilities immediately disappear from public catalog/media access. Public DTOs omit decision history and private credential IDs. Provider profiles expose only ID, display name and approved capabilities for a provider with public listings.

Lists and detail projections use repeatable-read snapshots, including typed details and attachments. Sorting includes deterministic creation/ID tie breakers. Numbered pages use per_page 1–50 (default 12), page 1–10000, exact total and has_more. A fixed dataset paginates without gaps/duplicates; concurrent edits between requests can change later pages. This is deliberately numbered pagination, not a cursor guarantee.

## Data, validation and prices

`202611050001_catalog.sql` advances schema metadata from 2 to 3 and adds:

| Table/view | Purpose |
|---|---|
| `listings` | Common owner/kind/text/location/amenities/base price/revision/review/publication fields |
| `property_details` | Validated typed JSONB property policies and descriptors |
| `vehicle_details` | Validated typed JSONB specifications, pricing/policies and credential reference |
| `tour_details` | Validated typed JSONB itinerary/group/duration/language/requirements fields |
| `room_types` | Stable room identifiers and details; omitted rooms become archived |
| `media_objects` | Owner, purpose, MIME, declared size, pending/uploaded/complete state, original hash |
| `listing_media` | Owned image relations and gallery order |
| `published_listings` | Canonical server-side public visibility predicate |

Room rows are never hard-deleted by the API. Foreign or invented room IDs fail; removed rows remain available for later inventory/booking references. The next phase must add canonical allocations/restrictions without treating the static room-unit descriptor as date availability.

Initial writes use PKR decimal-string minor units (maximum 1,000,000,000,000), with BigInt conversion from web rupees. Stored common prices are bigint; room rates/deposits are validated strings in typed payloads. Vehicle rates specify day/hour. Shared tour base rates are per person and private tour base rates per group. These are initial informational rates; no dated quote, tax/discount total, checkout or payment is implied. Phase 5 must define authoritative service/date pricing and availability.

Descriptions/policies preserve paragraphs. Scalar strings, array sizes, room/tour/vehicle capacities and time fields are bounded. Listing JSON and web listing forms are limited to 64 KiB. General identity forms retain their earlier 16 KiB limit. DTOs reject unknown fields and client role/owner assignment. Filters bind values in parameterized SQL; no submitted sort/query becomes executable SQL.

No review/rating aggregate exists yet. Rating filters accept 0–5; positive minimum ratings return no matches, rather than inventing reviews. Public screens show actual persisted data or empty/error state and explicitly omit date availability/booking claims.

## Media and storage

The platform-neutral API is `POST /media/uploads` → raw `PUT /media/{id}/content` → `POST /media/{id}/complete`. It requires an active approved provider, exact owned pending upload, declared byte length and supported purpose/MIME. A maximum 5 MiB/object and 200 objects/account bounds the initial workflow. Original bytes are hashed and checked from storage during completion.

JPEG/PNG decoding checks signatures, declared MIME, dimensions ≤6000 and allocation ≤64 MiB. Two blocking transform jobs may run concurrently. The server writes metadata-stripped JPEG full images (fit 1600×1200) and thumbnails (fit 400×300), without enlarging smaller inputs. Public GET serves the actual stored transformed bytes. A listing cannot attach another provider's, unfinished or document-purpose object.

Private credential PDFs check their PDF signature and remain owner/admin-only attachments. They are never public gallery objects and never appear as a public credential ID. Responses use no-store, nosniff and restrictive CSP; private file paths and storage credentials never enter DTOs. There is no claim of a malware scanner or full PDF parser.

Storage choices share the same access-controlled API:

- **Local:** `MEDIA_DRIVER=local`, configurable `MEDIA_ROOT`, default `.local-data/media`; unique temporary writes, file sync and atomic rename, Unix object mode 0600. Back up the database and object directory together.
- **S3-compatible:** `MEDIA_DRIVER=s3`, private bucket/region and optional HTTPS endpoint, using Rust `object_store` 0.12.5 with environment/workload credentials. API URLs stay unchanged for web/native. Explicit endpoint userinfo/query/fragment is rejected; local emulator HTTP requires deliberate non-production configuration. Bucket access must remain private.

Both adapter code paths compile. A localhost S3 protocol fixture verifies signed PUT/GET and exact byte round-trip with synthetic keys. The real app and full-stack tests use local durable storage. **No real cloud bucket/IAM/durability acceptance has been performed**, and no cloud resource or access key was created. Real provider configuration belongs to deployment acceptance.

Media hard deletion/automatic orphan cleanup/scanning/retention is not implemented in this phase. Images can be detached in an edit; operational cleanup is currently needed at quota exhaustion. Original and generated files remain development data. These limits are documented instead of being described as a production media lifecycle.

## Web and shared/native surface

| Web route | Implemented screen |
|---|---|
| `/`, `/catalog` | Search/filter/sort and published cards with real stored thumbnails |
| `/listings/{id}` | Typed detail, image gallery and room/vehicle/tour policies |
| `/hosts/{id}` | Safe public provider and its published listings |
| `/manage` | Own paginated listing management |
| `/manage/new/{kind}` | Create form for property, vehicle or tour |
| `/manage/{id}` | Own edit, room descriptors, selected photos, private credential selection, transition/history |
| `/listing-review` | Admin listing detail, private vehicle credential link and reasoned decision forms |
| `/status` | Earlier foundation connection/status page, moved from `/` |

The shared TypeScript client now exposes public/private listing and provider reads, CRUD/transition commands and upload init/raw Uint8Array/completion. No DOM File, React Router session or client secret is required by the Rust upload contract. Web File/preview controls belong only to web UI. Actual future React Native views, byte adapter/networking, secure storage and device acceptance remain separate work; no mobile app build is claimed.

## Fixtures and reproducible review

Run in the backend:

```sh
cargo run --locked --bin db -- migrate
MEDIA_DRIVER=local cargo run --locked --bin catalog-fixtures
```

Fixtures are explicit, non-production, additive/idempotent and preserve edited listing records. They install three clearly labelled synthetic service examples, stored generated landscape media and a synthetic private document. The sample provider has no known sign-in password and no admin flag. This is not real provider inventory or a bookable offer; no HTTP fixture/seed endpoint exists.

At handoff, local review services are web `http://127.0.0.1:5174`, release Rust API `http://127.0.0.1:4000`, PostgreSQL port 5433/schema 3. Temporary acceptance servers/databases are stopped/dropped by their own harness. No worker, automation or Phase 5 process was started.

## Verification — 43 passing tests/journeys

| Suite/gate | Actual result |
|---|---|
| Backend default suite | 10 pass: Phase 3's nine plus local S3 protocol round-trip |
| Explicit schema/database suite | Two pass in disposable PostgreSQL databases |
| Explicit identity suite | Eight pass, preserving browser/native auth and concurrency guarantees |
| Explicit catalog/media suite | Six pass in disposable databases with unique temporary object roots |
| Shared/frontend unit suite | 13 pass, including raw native bytes and malformed catalog rejection |
| Dev/prod proxy suites | Two pass, retaining credential/error/streaming behavior |
| Real Rust + PostgreSQL frontend journeys | Two pass, in development and production frontend serving modes |
| Rust format / strict Clippy / all-target build | Pass |
| Rust debug/release binary builds | Pass, including explicit catalog-fixtures CLI |
| Compiled OpenAPI and generated web/shared types | Reproducible export/drift checks pass |
| Web format, lint, route/type checks, production build | Pass |
| Browser review | Home cards, city/rupee filters, room detail/gallery and safe provider profile verified |

The six catalog tests cover all three services, private/draft visibility, review versus publication, edit invalidation/stale revisions, approved capability/ownership, foreign media/rooms, private PDF and actual stored bytes, image normalization/type/size rejection including structured 413, all review transitions/archive, web cookie CSRF, pagination/filter totals, owner suspension and additive fixture/production guards.

Each actual frontend journey first performs the real Phase 3 identity flow, then uploads an image through the native shared client, opens/submits the real tour form, checks stored typed details, submits to review, approves through the admin web form, publishes through the owner form, verifies public search/detail/gallery/provider, unpublishes and proves public reads fail. Both keep separate temporary database and media roots. Production frontend mode uses backend APP_ENV=test; no production mail/deployment acceptance is claimed.

Browser observations: the initial home showed three stored synthetic cards; a real form submission for Hunza and PKR 1000–1500 showed two; the property detail showed persistent bed/capacity/room/policy fields; the provider link showed the safe profile and its three listings. Evidence files: `Evidence/phase-4-catalog.jpg`, `Evidence/phase-4-filtered-catalog.jpg`, `Evidence/phase-4-property-detail.jpg`.

Initial verification found and corrected tiny-image upscaling, an SSR assertion sensitive to React text comments, and required ETag behavior in the local S3 fixture. The tests were rerun after fixes. Security checks were not disabled. Localhost execution permissions were used for tests that bind servers. No remote Actions execution/push occurred; backend CI now explicitly runs the six PostgreSQL catalog/media tests. Cross-repository acceptance remains local until remotes/checkouts are configured.

## Scope and next phase

Production real mail, actual cloud bucket/IAM tests, object cleanup/scanning/retention and actual mobile-device builds remain explicit later gates. Base rates are not final quotes; no date availability, inventory allocation, booking, payment or chat is implemented. Legacy source and root manifests remain a reference and are not removed.

Next is **Phase 5 — inventory, calendars and authoritative pricing**. Read its tasks before changing static room/tour/vehicle descriptors. Preserve current identity, ownership, revision visibility, stable room IDs, image privacy and native contracts. Define service date/time/timezone ranges, concurrency-safe capacity, rates/restrictions, quotes, calendars and invariant tests together. Stop here until user instruction.

Both repositories receive local Phase 4 commits on their existing codex branches. Exact IDs are reported in the chat and `git log -1`; backend cross-reference and machine evidence live in the ledger and `Inventories/phase-4-checks.json` / `Inventories/phase-4-source-manifest.json`. Nothing is pushed or deployed.
