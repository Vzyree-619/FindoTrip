# Web verification

Local checks on 30 December 2026 · [[33 - Web Architecture and Delivery]] · [[34 - Web Interface Guide]] · [[09 - Implementation Plan]]

## What was tested

The web baseline was `7b9ab78`. Public delivery and the redesigned workspaces first landed at `e2f60e0`. Traveler pagination, focus and staff error recovery landed at `f911e21` on `revamp`. Backend `384a12d` on `main` includes the companion workspace API, statement and queue changes and schema 41. Reporting adds backend `a34b075`, schema 42 and the provider and listing reports. The deployment target was an isolated local rehearsal.

- Used Node 24.18.0, React and React DOM 19.3.1, Vite 6.4.6, Chrome 158.0.8127.88, axe-core 4.14.1 and disposable PostgreSQL 18.7. The website and Rust API ran separately on loopback. The production web tests used the server bundle.
- Passed web formatting, lint, type generation, type checking, OpenAPI comparison, production build, 70 unit tests and both proxy tests. The web dependency audit reported zero known vulnerabilities in that run.
- Passed Rust formatting, locked builds, export comparison, 76 ordinary and explicitly enabled fixture tests in total, and Clippy with warnings denied. Database cases include scope, ties, removals on a page boundary, media privacy, ledger arithmetic beyond JavaScript's safe integer range and allocation release.
- Passed both real-stack development and production journeys. The payment adapter used synthetic events and loopback fixtures. The in-browser journey exercised all three services, offline evidence, provider confirmation, cancellation, refund, completion, reviews, replies and staff moderation. The tests also check unauthenticated reads, unrelated users, CSRF rejection, permissions and private downloads.
- Regenerated contract types for both web and the shared client. A stale Rust process or copied schema can invalidate these results. Confirm the running schema and rebuild both applications together.

## Public delivery measurements

[All 60 observations](Evidence/Web-2026-12-30/lcp-measurements.json) · [Browser measurement code](../../frontend/acceptance/performance.mjs) · [Asset checks](../../frontend/integration/proxy.test.mjs)

Each cell shows medians before and after the discovery change. Ten cold browser contexts per route per build. A batch contains five runs per route. The order was baseline, new, new, baseline. Both used the same API, three published listings, three uploaded photos and production servers. The comparison isolates the public web change from the backend release. Local browser emulation used 390 × 844 CSS pixels, DPR 2, 4× CPU slowdown, 60 ms latency, 1.6 Mbps down and 0.75 Mbps up. The observer sampled through 600 ms after load.

| Page | LCP in milliseconds | LCP change | Encoded resource bytes | HTML bytes | CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 696 → 522 | −25.0% | 430,627 → 196,343 | 13,024 → 17,593 | 0 → 0 |
| Catalog | 628 → 544 | −13.4% | 430,627 → 194,803 | 13,572 → 17,984 | 0 → 0 |
| About | 482 → 438 | −9.1% | 321,989 → 154,654 | 6,454 → 9,628 | 0 → 0 |

Median first byte was 62 ms for each page and build. Resource sizes exclude the document and HTTP headers. The document grew as the server delivered more information. The home and catalog LCP elements changed from a heading to an image. The home LCP range moved from 612–756 ms to 504–588 ms. The About ranges overlap. Treat the smaller differences cautiously. These measurements cannot establish a Lighthouse score, production Core Web Vitals, organic ranking or real mobile performance.

The production proxy test parses the initial home document. It rejects dashboard, editor, workspace and symbol chunks there. It budgets 105 KiB for JS, 10 KiB for CSS, 40 KiB for WOFF2 and 4 KiB for SVG across the linked build assets. The photo payload and document are measured separately. The proxy exercises Brotli, gzip, identity, negotiation failure, immutable assets and cache variation. Personal HTML is served without storage. Check canonical and Open Graph URLs against the configured public origin. Preserve case-sensitive resource IDs, page numbers for distinct pages, explicit noindex for private, filtered and failed states, and clean sitemap URLs.

Repeat with a clean build of each revision, fresh browser contexts, identical photos and no other CPU-intensive job. Keep the runner version fixed across both checkouts. For staging, inspect each public template on real devices. Break down response time, LCP element, layout shift and interaction latency by route, viewport and connection category. Compare equivalent traffic windows. Never send complete query strings, session IDs or booking IDs to performance telemetry.

## Browser and keyboard coverage

[Journey](../../frontend/acceptance/browser-personas.mjs) · [Screen matrix](../../frontend/acceptance/screen-audit.mjs) · [Synthetic screenshots](Evidence/Web-2026-12-30/)

The expanded browser journey passed **294 screen checks** across 98 route and role combinations at 320, 768 and 1,366 CSS pixels. It also completed 196 text-spacing and enlargement checks. It ran **196 axe scans** at the smallest light and largest dark widths with reduced motion. There were no reported violations in the chosen automated rules. Every checked document had one title, one h1, one main target, no horizontal page overflow and the expected private indexing rules. Dynamic listings, all three service types, the provider editor, inventory, booking details and payments used actual fixture IDs.

A separate text-sizing pass used 87 page and role combinations and 174 spacing or enlargement checks. The [test](../../frontend/acceptance/text-sizing.mjs) sets extra letter, word, line and paragraph spacing at 320 px, then doubles the original computed font size and line height at 1,366 px. It checks page overflow and selected labels and controls. The sidebar now grows with text, wraps long destinations and keeps the user name within the header. Physical zoom and assistive technology still need human review.

A separate populated fixture passed 255 screen checks and 170 scans, including ticket threads, voucher, selected dates and a larger history. These two sets overlap. Do not add them to claim distinct coverage. The interface guide has 33 reference captures. The new editor examples use desktop widths of 1,380 or 1,440 px and a 390 px phone layout. No production accounts were used.

| Risk | Evidence | Still to check |
| --- | --- | --- |
| Early interaction during hydration | React 18 intermittently failed when Tab and Enter reached the skip link very early. The production regression now exercises twelve early interactions under 4× CPU slowdown. The React 19 run kept focus and reported no uncaught hydration error. | Repeat on slower phones, alternate browsers and real assistive technology. |
| Focus and navigation | Escape returns focus from the compact menu. Skip bypasses the rail. Account → Workspace → Bookings retains one document. Preferences takes focus and Tab enters its first control. Repeated Older links focus the review section. | Large zoom, voice control, hardware keyboards and long translated strings. |
| Long traveler history | With 174 bookings the review editor count fell from 89 to 9. HTML fell from 174,162 to 47,030 bytes. DOM nodes fell from 3,449 to 690. Height at 390 px fell from 8,199 to 3,863 px. Four pages exposed 24 different visits and kept the written list unchanged. | Repeat on production-like history distributions and monitor database latency. |
| Unavailable and denied states | Both server modes exercise backend outages, session separation and recovery. Staff overview returns 401, 403 or 422 for the relevant failure. A duplicate period and malformed private links receive recovery paths. | Hosted proxy errors, dropped cellular connections and expired external sessions. |

## Administrator audit history

[Browser and HTTP scenarios](../../frontend/acceptance/audit.mjs) · [Filter and disclosure checks](../../frontend/tests/audit.test.ts) · [PostgreSQL checks](https://github.com/Vzyree-619/findotrip-backend/blob/main/tests/inventory/audit_log.rs) · [[34 - Web Interface Guide#Audit history]]

- The browser fixture crosses the 50-event boundary. It follows an actor and subject, changes category, removes filters, exercises empty and invalid selections and moves between older and latest events. At 390 px Escape returns to the toggle. Separate captures cover the light desktop feed and dark compact feed.
- The HTTP journey saves a rendered export link, records another settings event and compares the downloaded bytes with the earlier rows. Changing the upper bound while keeping the original comparison value must return 409 without an attachment. Signed-out and non-administrator callers receive 401 and 403. Malformed and repeated filters receive 422.
- The validator cases include IDs above the JavaScript safe integer limit, exact microsecond boundaries, missing and out-of-group actions, actor path characters, free text, duplicated records and cursors inconsistent with the page. The API verifies actor, system, dates, category and ID filters against a real database. No new schema migration is needed.

The extended scan outlasted the original price quote on a busy machine. The inventory check now gets a fresh quote immediately before blocking the departure. It checks the changed configuration flag and compares every snapshot field. The production expiry policy is unchanged.

## Provider drafts

[Editor browser checks](../../frontend/acceptance/listing-editor.mjs) · [Form tests](../../frontend/tests/listing-form.test.ts) · [Response tests](../../frontend/tests/listing-boundaries.test.ts) · [[34 - Web Interface Guide#Listing editor]]

- The property, vehicle and tour journeys create a draft, correct an invalid price, save, submit for review, receive approval, publish and configure inventory. They verify preview rates and units, the first selected image, the cover order after saving, and independent room inputs after adding and removing a row. An unapproved traveler receives 403 for each creation path.
- Two guide tabs loaded revision 1. The first saved revision 2. The second received a conflict while its own title and revision 1 remained on screen. Discarding the second draft left the first save intact. Escape also returned to an unsaved draft at 320 px.
- A synthetic PDF in the photo input failed locally. The dedicated credential upload selected the private document. After 201 newer uploads the selected photo and credential were both outside the listing owner’s latest 200 uploads. Chrome reloaded the draft, changed an amenity, saved revision 2 and confirmed both IDs survived another reload. An authorized reviewer downloaded the PDF and a traveler received 404. The shared client rejects public projections containing a credential or review history, invalid room references, duplicate media and malformed prices.
- The production build reported 6.72 kB gzip for the editor route and 2.11 kB gzip for the editor stylesheet. The listing queue entry was 2.29 kB gzip. These are individual chunks, excluding shared imports. The public asset checks run separately.

## Request reports and roles

[Staff screen](Evidence/Web-2026-12-30/provider-responses.png) · [Listing screen](Evidence/Web-2026-12-30/listing-performance.png) · [Phone](Evidence/Web-2026-12-30/listing-performance-phone.png) · [API fixture](https://github.com/Vzyree-619/findotrip-backend/blob/main/tests/inventory/request_reports.rs) · [HTTP and browser tests](../../frontend/acceptance/request-reports.mjs)

- The isolated database fixture submitted 22 requests across 15 providers. Two acceptances and one decline at 5, 15 and 100 seconds yielded a 40-second average. One cancellation, one expiry, one staff decision and 16 waiting submissions complete the cohort. Repeat events, equal timestamps, pre-submission events and exclusive boundaries are explicit cases. The platform aggregate matched. One provider saw eight submissions and a 10-second average. Giving that account staff permissions left the personal report unchanged.
- The staff view returned pages of 12 and three. A second query limited the rows to 14 providers with outstanding requests. After the boundary provider responded, the same cursor still led to the correct last two providers. This checks the current snapshot without pinning an old copy of each page.
- A separate populated screen fixture used 413 requests across 15 providers. Chrome at 1,380 and 320 pixels verified 12 and three disjoint groups, the correct names in both page exports and eight waiting groups. At 768 and 390 pixels the provider saw three listings and could open the correct vehicle request. The exports omitted booking references and contact columns. The dates and waiting filter survived a service change.
- A past utilization fixture had moved the confirmation back to 2020 while leaving submission in the current period. That synthetic request correctly appeared unanswered. The test now places the hold, submission and decision in chronological order. No persisted user records were edited.

## Catalog read comparison

[All six runs](Evidence/Web-2026-12-30/catalog-42.json) · [Test code](https://github.com/Vzyree-619/findotrip-backend/blob/main/tests/catalog/volume.rs) · [Mixed listing fixture](https://github.com/Vzyree-619/findotrip-backend/blob/main/tests/sql/catalog_volume.sql) · [Page query](https://github.com/Vzyree-619/findotrip-backend/blob/main/src/sql/listing_page.sql)

The previous API read each service, its active rooms, photo IDs, rating and private history separately for every listing. The new code reads the count, ordered IDs and the whole page in three data queries. A single detail uses the same projection. There is no schema change. Tests verify every returned listing in sort order, active rooms, cover ordering, empty public history, blank public credentials and a distinct 100-event cap per private listing.

The comparisons used backend `a34b075` and the batched implementation in `edbdf8a` with the same test on PostgreSQL 18.7. Each test created 2,400 published properties, vehicles and tours in equal numbers, two images per service, 12,000 relevant history events and 50,000 unrelated events. These are sequential, in-process requests through the unoptimized Rust test service, including JSON decoding. Each cell below reports the median of three runs of 20 requests, after two warm-ups per run. Percentiles use nearest rank. Load on the developer machine varied between runs. Compare these to one another, separately from the concurrent HTTP test.

| Route and page size | p50 before → after, ms | p95 before → after, ms |
| --- | ---: | ---: |
| Public · 12 | 34.649 → 21.498 | 45.492 → 26.880 |
| Public · 50 | 74.144 → 25.721 | 92.984 → 29.673 |
| Provider · 12 | 77.076 → 18.153 | 102.947 → 20.259 |
| Provider · 50 | 389.467 → 28.242 | 428.155 → 32.465 |
| Staff · 12 | 96.981 → 19.094 | 107.689 → 22.177 |
| Staff · 50 | 366.486 → 28.282 | 385.631 → 34.656 |

## Database and request workloads

These budgets were defined in the acceptance runner before measuring. Times include both accepted and rejected requests for the contested resource. Allocation checks run after cancellation.

| Exercise | Observed | Local acceptance limit |
| --- | ---: | ---: |
| 120 catalog requests, concurrency 12, 2,400 generated properties | p95 126.7 ms | 500 ms |
| 24 competing property requests, two holds across both nights | p95 102.3 ms | 2,000 ms |
| 24 competing vehicle requests, one hold | p95 69.2 ms | 2,000 ms |
| 24 competing tour requests, four holds | p95 75.6 ms | 2,000 ms |
| 24 member streams on two replicas for one conversation | p95 1,997.9 ms | 4,000 ms |
| 24 member streams on two replicas across six conversations | p95 1,943.4 ms | 4,000 ms |
| 30 announcements, 15,000 eligible deliveries, two workers | 15,236.7 ms | 25,000 ms |

The earlier catalog run used sparse synthetic records. The updated fixture also creates a room per property. With that fixture, 12 concurrent clients measured 190.0 ms at p95 before batching and 126.7 ms after. Separate runs varied with host load. Both met the existing 500 ms budget.

The [chat workload](../../frontend/acceptance/chat-load.mjs) uses cancelled and completed bookings for each service. Both replicas accepted both members in every conversation. Twenty-four unrelated provider reads were rejected. Each conversation's four streams carried only the refetch signal and the committed event ID. Idempotent retries preserved the event cursor and a single message. The timing excludes the subsequent history request.

[Raw overview timings](Evidence/Web-2026-12-30/overview-41.json) · [PostgreSQL exercise](https://github.com/Vzyree-619/findotrip-backend/blob/384a12d/scripts/measure-overview.sh)

The overview exercise creates temporary tables containing 105,120 bookings from 19,613 buyers and 521 providers. It analyzes the tables, runs six executions of each prepared statement and rolls back. Median SQL execution in milliseconds below excludes the first warm-up per group. A custom plan can use the actual parameters. A generic plan represents a reused statement across periods. This exercise covers the two main statements, excluding network, authorization and queue totals.

| Statement | 7 days | 28 days | 90 days |
| --- | ---: | ---: | ---: |
| Activity, custom | 7.074 | 24.197 | 85.464 |
| Activity, generic | 7.583 | 22.006 | 61.114 |
| Five recent holds, custom | 0.050 | 0.047 | 0.043 |
| Five recent holds, generic | 0.058 | 0.110 | 0.060 |

[Submission query timings](Evidence/Web-2026-12-30/requests-42.json) use the same 105,120-booking shape, including 79,570 submissions. Two separate local runs compare schema 41 with schema 42. For each combination the table shows the median of five executions after one warm-up. The second run overlapped other build and test work. The fixture uses temporary bookings and events and a small lookup directory. These numbers measure SQL execution only. They do not predict end-to-end latency or production averages.

| Scope and plan | 7 days, ms before → after | 28 days, ms before → after | 90 days, ms before → after |
| --- | ---: | ---: | ---: |
| Staff, custom | 54.689 → 10.767 | 63.210 → 32.433 | 170.079 → 73.087 |
| Staff, generic | 57.512 → 9.911 | 72.816 → 27.734 | 145.815 → 87.295 |
| One provider, custom | 0.997 → 0.599 | 1.126 → 1.121 | 0.461 → 1.967 |
| One provider, generic | 46.174 → 1.025 | 45.884 → 2.362 | 56.325 → 5.915 |

The original generic plan read every booking. The partial index bounds the scan by submission time. The custom 90-day single-provider median increased by 1.506 ms in this run. Check actual staging traffic and plan selection before adding more indexes. A separate trial on this sample used roughly 1.7 MiB for the partial date index.

The two ordinary index builds in schema 41 and the additional submission index in schema 42 require a planned write pause. A 41 to 42 rehearsal retained 174 bookings, 270 events, three users, three reviews and seven ledger transfers in each of two isolated databases. Repeating migration preserved the counts. Each mismatched binary rejected the other schema. All three indexes were ready and valid. The local database archive rehearsal verified rollback on restore collision, archive access controls, restored records, identity sequence, schema check, API readiness, careers display and one broadcast delivery across two worker restarts. Media, hosted topology and gateway reconciliation require separate evidence.


## Reproducing the local checks

Follow the [web prerequisites](../../frontend/README.md#verification) and [Rust verification guide](https://github.com/Vzyree-619/findotrip-backend#verification). Use synthetic data and an isolated PostgreSQL role allowed to create and remove disposable databases. Export `TEST_DATABASE_ADMIN_URL` privately. Use PostgreSQL 18 clients. Set `PSQL_BIN` to a suitable psql executable for web acceptance, or `PG_BIN` to the directory containing the three PostgreSQL client tools for the recovery rehearsal. Keep service credentials outside build contexts, logs and screenshots.

From the Rust checkout, run the following. The two Stripe values are intentionally synthetic. The inventory tests provide the local fixtures.

```sh
cargo fmt --check
cargo build --locked --bins
cargo run --locked --quiet --bin export-openapi | cmp - contracts/openapi.json
cargo test --locked
cargo test --locked --lib -- --ignored
cargo test --locked --test database --test identity --test catalog -- --ignored
FINDOTRIP_CATALOG_LOAD=1 cargo test --locked --test catalog mixed_catalog_pages -- --ignored --nocapture
STRIPE_SECRET_KEY=sk_test_findotrip_fixture STRIPE_WEBHOOK_SECRET=whsec_findotrip_fixture cargo test --locked --test inventory -- --ignored
cargo clippy --locked --all-targets --all-features -- -D warnings
python3 scripts/rehearse-db-restore.py
```

For the SQL-only checks, point the PostgreSQL client at an explicitly selected, freshly migrated disposable database and run the following. The SLA script also passed at schema 41. Both tests use rollback.

```sh
psql -X -v ON_ERROR_STOP=1 -f tests/sql/support_sla.sql
bash scripts/measure-overview.sh
```

In `FindoTrip/frontend`, use Node 24. Set `BACKEND_ROOT` to the sibling Rust checkout when it is outside the default location. Set `PLAYWRIGHT_MODULE` to the local Playwright module entry and `CHROME_BIN` to the Chrome executable. Set `AXE_CORE_PATH` to a local copy of `axe.min.js` for the first journey. The scanner loads only in the test browser. Run the timed workloads separately on an idle host.

```sh
npm ci
npm run format:check
npm run lint
npm run typecheck
npm run api:check
npm test
npm run build
npm run test:proxy
npm audit --audit-level=high
FINDOTRIP_HYDRATION_LOAD=1 FINDOTRIP_TEXT_LOAD=1 npm run test:identity
unset AXE_CORE_PATH
FINDOTRIP_INVENTORY_LOAD=1 FINDOTRIP_CATALOG_LOAD=1 FINDOTRIP_CHAT_LOAD=1 FINDOTRIP_WORKER_LOAD=1 npm run test:identity
```

For a faster screen-only pass within the browser journey use `FINDOTRIP_SCREENS_LOAD=1` without axe. For LCP, start a separate production preview with matching origins and run `npm run test:performance` against the loopback `WEB_PUBLIC_ORIGIN`. Use the same runner for the baseline. Never point destructive fixture setup at shared data.

## Release image rehearsal

The [operator instructions](../../deploy/RUNBOOK.md) and [[31 - Deployment Packaging and TLS]] describe the migration, smoke test and rollback. Local web image `0efc3368a32f` and backend image `bbbfbe7dd17a` passed at schema 41. The new report build used web image `d6c96da0c5a2` and backend image `918e6add560c` on schema 42. The provider editor image `95327b9e8236` passed first against `918e6add560c` and again against the batched catalog image `98ee72e5e981` at schema 42. The audit pairing used web image `272fd6fe3b59` and backend image `665310ed084c`. The latter used the offline build stage with a CPU limit and copied its optimized binaries into the pinned runtime. All pairings passed with the trusted local CA. The Rust release build used a build-stage cache verified against Cargo.lock after a registry timeout. The two stable-state HTTPS checks passed after readiness retries. This exercise verified delivery and restart on one local host.

## What local evidence cannot establish

- Hosted search visibility, real-user Core Web Vitals, geographic latency, representative statement size, normal traffic mix and infrastructure alert delivery need a controlled staging release.
- The gateway fixture cannot replace an independently reconciled test payment and refund. Merchant policy, approved mail delivery, external sign-in, geocoding and final legal content remain open. See [[13 - Feature Traceability]].
- A historical credential finding in the archived web history requires owner-side verification of revocation or rotation. Passing current-tree scans cannot establish past revocation. Do not paste the value into the vault or rewrite shared Git history.
- A browser scan cannot certify accessibility. Include physical devices, keyboard, switch input, screen readers, large text and an actual printed voucher in release acceptance.
