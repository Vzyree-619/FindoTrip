# Web architecture and delivery

Reviewed 30 December 2026 · [[00 - Context Wall]] · [[09 - Implementation Plan]] · [[34 - Web Interface Guide]] · [[35 - Web Verification]]

## Decision

Keep the two repositories and a single transactional Rust service with a separate worker. Keep React Router server rendering in `FindoTrip/frontend` and the portable JSON client in `packages/api-client`. Availability, quotes, reservations, cancellations and ledger changes depend on the same data. Moving each into a separate service would move locking, consistency and retry problems across a network before the product has demonstrated a need for that split.

Keep web navigation, labels, form behavior and rendering in the web app. Use Rust as the authority for identity, ownership, inventory, payment evidence and decisions. PostgreSQL transactions protect the invariants. Store uploaded media behind its publication and ownership checks. Slow external effects belong in durable jobs. Both the worker and API check the database schema at startup. Run migrations explicitly.

```mermaid
flowchart LR
  B[Browser] --> E[HTTPS edge]
  E --> W[Node SSR and route actions]
  W -->|Server requests| A[Rust API]
  W -->|Same origin browser proxy| A
  N[Future native client] -. Bearer .-> A
  A --> D[(PostgreSQL)]
  A --> M[Media store]
  J[Worker] --> D
  J --> X[Mail and payment adapters]
  A --> X
```

The browser sees one public origin. Server loaders forward the authenticated request to the internal API, while browser uploads and event streams cross the same-origin proxy. Preserve repeated Set-Cookie headers, the actual scheme, stream cancellation, media size limits and private response headers. An authenticated read or mutation always verifies the current actor. A menu, query parameter, cursor or cached copy of the viewer cannot grant authority.

## Findings, changes and residual risk

| Observed problem | Change delivered | Remaining check |
| --- | --- | --- |
| Public discovery brought editor and private navigation code into its critical path. Generic metadata made listings hard to distinguish. | Separate public and dashboard route trees. Public HTML includes descriptive titles, trusted canonical URLs, page metadata, structured data where appropriate and crawlable links. Precompress versioned assets and serve small catalog photos. | Measure field LCP, INP and CLS for each template and inspect the public origin in search tooling after staging approval. |
| An application queue served as the staff landing page. Reading only the first page produces wrong totals. | Add `/admin/overview` backed by an authorized repeatable-read snapshot. Count full queues, the local hold cohort and the five latest bookings. Link each figure to the corresponding workflow. | Reconcile at the expected hosted volume and track the effect of the two new indexes on writes. |
| Long histories rendered scores of hidden review forms. Repeat visits looked identical. | Load the next three trips and independent six-item pages for favorites, eligible stays or experiences and written reviews. Use trip end times and server-computed editing permission. Return keyboard focus after paging. | Check real traveler vocabulary, time formatting and long translations with a diverse pilot. |
| Provider replies and staff moderation overlapped with the personal workspace. | Split queues by actor, stable cursor and state. Fetch listing media controls only inside the editor. Keep report details off public views. | Verify stale decisions and retention behavior against the agreed moderation policy. |
| Platform and provider balances were easy to confuse. A sum over one ledger page would be misleading. | Scope statements explicitly, compute all-time balances in Rust and page the ledger, disputes and payouts separately. Preserve integer precision through the JSON boundary. | Reconcile a genuine test-gateway charge and refund before enabling a payment method. Decide merchant and settlement policy. |
| Search and booking could disagree over stay limits and resource eligibility. | Use the same eligibility rules and batch the stay inventory read. Test room quantity, vehicle buffer and guide conflicts under concurrent holds. | Rehearse peak date searches with the real distribution of service types. |
| An early keyboard action could break hydration. The container could pick up a developer's installed packages. | Keep a browser regression for immediate Tab and Enter. Use the verified React pair, isolated Docker contexts, pinned base images and lockfiles. | Exercise physical iOS and Android browsers, assistive technology and the hosted edge. |

## Where a change belongs

| Boundary | Starting files | Rule |
| --- | --- | --- |
| Public documents | [routes](../../frontend/app/routes.ts), [root](../../frontend/app/root.tsx), [discovery](../../frontend/app/lib/discovery.ts), [site navigation](../../frontend/app/components/site.tsx) | Produce useful server HTML first. Keep private CSS and editor modules out of public entry points. |
| Workspaces | [layout](../../frontend/app/routes/dashboard-layout.tsx), [navigation](../../frontend/app/lib/workspace-navigation.ts), [design guide](34%20-%20Web%20Interface%20Guide.md) | Shared navigation owns role selection and focus. A feature owns its filters, state, forms and charts. Keep URLs meaningful after a reload. |
| Web server | [server](../../frontend/server/), [server client](../../frontend/app/lib/client.server.ts), [route helpers](../../frontend/app/lib/) | Translate HTTP, cookies, CSRF and form input. Render denial and retry states. Keep payment keys and database access in Rust. |
| Shared transport | [client](../../packages/api-client/src/index.ts), [validation](../../packages/api-client/src/validation/), [contract steps](../../frontend/README.md#contract-changes) | Export from compiled Rust, import OpenAPI, regenerate both schemas and validate responses at runtime. Treat IDs, signed minor units and page tokens as opaque strings. Test invalid shapes. |
| Domain service | [Rust sources](https://github.com/Vzyree-619/findotrip-backend/tree/main/src), [SQL](https://github.com/Vzyree-619/findotrip-backend/tree/main/src/sql), [contracts](https://github.com/Vzyree-619/findotrip-backend/tree/main/docs) | Authorize before sensitive reads, calculate from one instant, lock writes in a consistent order and commit related events together. Keep background work restartable. |
| Releases | [deployment](../../deploy/README.md), [recovery](https://github.com/Vzyree-619/findotrip-backend/blob/main/docs/database-recovery.md) | Build and version both images. Restore rehearsals and migration checks precede traffic. Release additive API fields before web code consumes them. |

### Structure still worth improving

The top-level Remix app and its dependencies remain a reference. The repository landing page names the new entry points. Use `frontend/` for all web commands. Preserve the original media and provenance until P15 has an accepted replacement decision for each family. A large deletion or branch rename has no place in a routine UI change.

Support tickets and chat still combine several responsibilities. Extract components at a workflow boundary when changing a feature. For tickets, separate the queue, thread and staff-only notes. For chat, keep network retry, subscription cleanup and thread presentation independent. Keep all authorization and validation tests through each move. In Rust, follow the smaller `administration/overview`, `workspace/dashboard`, `workspace/page` and `workspace/queues` modules. Avoid introducing generic repositories or an extra API layer for a single use.

### Provider editing and delivery

The old provider route contained the listing queue, review actions, draft form, upload transport and untyped writes. [Catalog](../../frontend/app/routes/catalog.tsx) now owns the queues. [Listing editor](../../frontend/app/routes/listing-editor.tsx) loads the owned listing or checks a new service capability, then reads uploads only for an editable draft. The independent [editor components](../../frontend/app/components/listing-editor/) handle rooms, service terms, preview, file choices, navigation protection and publication actions. The editor stylesheet and interactive logic load on the private route.

The [server action](../../frontend/app/lib/listing-action.server.ts) selects review or provider commands from the route and sends the submitted CSRF token to Rust. [Form parsing](../../frontend/app/lib/listing-form.ts) validates exact PKR amounts, UTF-8 limits, category fields, duplicate controls and the revision. IDs from a form are untrusted. Rust checks ownership, live allocations, upload purpose, status and current revision in the transaction. [Response validation](../../packages/api-client/src/validation/listings.ts) distinguishes public and private projections before document serialization. A public vehicle has a blank credential reference and the public listing has no decision history.

After a successful edit the redirect reads the new revision. A failed enhanced form keeps the existing revision and unsaved input in memory. A second tab can open the server version for comparison. There is no background save, local draft cache, automatic merge or silent retry of a write. Retain the [browser cases](../../frontend/acceptance/listing-editor.mjs) when changing these boundaries.

### Catalog read cost

Search and provider and staff listing queues first select authorized IDs with stable tie breakers. Read the corresponding room, photo, rating and service data in one [page projection](https://github.com/Vzyree-619/findotrip-backend/blob/main/src/catalog/projection.rs) in the same snapshot as the count. Preserve ID order when joining related data. Limit the decision history for each listing individually. Public reads require the publication view and omit decisions and private credential IDs. The inventory view passes its existing transaction to the same projection. See [[35 - Web Verification#Catalog read comparison]].

### Audit history and exports

The [Rust audit module](https://github.com/Vzyree-619/findotrip-backend/blob/main/src/administration/audit_log.rs) defines the actions allowed in this feed. The query and filter options both use that list. The [shared validator](../../packages/api-client/src/validation/audit.ts) checks the response before a loader can embed it in HTML. [Filter parsing](../../frontend/app/lib/audit-page.ts) is shared by the page and the export. Dates become midnight in Pakistan. Preserve decimal ID strings and check precision at both boundaries.

The [CSV module](../../frontend/app/lib/audit-csv.server.ts) compares the exact allowed columns in display order. A page link includes an upper ID and a digest of those CSV bytes. A later, smaller ID can commit between requests. If that changes the CSV, the download returns 409. Each read still requires current administrator access. The digest grants no authority and provides no proof of origin. Keep raw notes, contact fields and actor display names out of downloads. No database snapshot stays open across requests.

### One definition for three report views

The platform, provider and listing reports use one [submission cohort](https://github.com/Vzyree-619/findotrip-backend/blob/main/src/sql/provider_decisions.sql). A submission can occur after its hold date. Filtering it by the hold date would miss valid requests. Schema 42 indexes just submitted records. The [grouped query](https://github.com/Vzyree-619/findotrip-backend/blob/main/src/sql/provider_groups.sql) calculates the overall average from individual decisions and returns at most 12 rows plus a continuation. Its waiting filter applies to groups. The date and service filters apply to the full cohort.

Staff and provider routes share [the view](../../frontend/app/routes/request-report.tsx), [date handling](../../frontend/app/lib/report-window.ts) and [export](../../frontend/app/routes/request-report-export.ts). The API uses separate permission checks. A caller cannot supply another provider ID. The [client validator](../../packages/api-client/src/validation/request-report.ts) checks scope, period, outcome sums, page continuation, waiting references and permitted fields before the loader serializes data. New optional fields need an explicit visibility review. The chart uses CSS and labeled counts, with no third-party script on public routes.

## Product plan and evidence

Begin with a limited set of bookable routes and providers whose availability can be checked by hand. A successful pilot means a traveler completes a real supported journey and a provider can fulfill it. Follow up on confusing decisions before widening acquisition. The metrics below are evaluation proposals. No external tracker or product target has been enabled.

| Decision | Evidence to review | Action if weak |
| --- | --- | --- |
| Can a visitor find a viable service? | Run a fixed set of destination, date and party-size tasks for all three services. Record no-match cases, stale prices and time to an accurate offer. | Correct availability and missing content before increasing acquisition. Validate public metadata and performance by page type. |
| Where do travelers abandon a request? | Compare submitted holds divided by created holds, then ever-confirmed holds divided by submitted holds. Use the same PKT cohort and observation window. Show counts and exclude a zero denominator. | Review quote expiry, checkout errors and unclear provider requirements with participants. Do not infer visitor conversion from a hold cohort. |
| Can providers respond and deliver? | Review timely decisions on submitted requests, response time, fulfilled bookings and post-confirmation cancellations separately. Compare like services and similar capacity. | Review availability practices and response workflows with a provider. Avoid ranking small samples or inferring attendance from seat inventory. |
| Can staff keep up? | Read current open queues, elapsed and business-hour replies, overdue worker items and unresolved disputes alongside staffing coverage. | Assign owners for the oldest cases. Inspect job failures and verify delivery before resending. |
| Can we accept payments responsibly? | Match every test charge, refund and payable to external evidence and the balanced ledger. Track offline evidence separately. | Hold the affected payment method until discrepancies, callbacks, settlement and operator responsibilities are resolved. |

Before the pilot, recruit a traveler, a provider for each service and a staff reviewer. Give them tasks without a product walkthrough. Observe where they hesitate or need help. Record aggregate completions, time bands, failure category and device class with permission. Exclude email addresses, personal identifiers, exact searches, session tokens, message contents and payment references. Compare matching weeks after a change and label incomplete recent cohorts. Agree a threshold and decision owner before using a metric to expand rollout.

## Sequencing

1. **P01–P06 and P08–P11** keep the shared shell, public discovery, inventory, booking, review and finance checks green on every change. Review architecture when a measured bottleneck or a new role warrants it.
2. **P07 and P12** collect merchant policy, terms and provider configuration in parallel with work that can be verified locally. Leave unavailable providers disabled. Verify the external sandbox, approved email and identity callbacks separately.
3. **P13** repeat browser, keyboard, database, dependency, privacy, scale and recovery exercises. Carry the public transfer budgets into CI. Use [[35 - Web Verification]] to separate local evidence from outstanding field checks.
4. **P14** use the release runbook on an isolated host with the real TLS path and controlled provider egress. Require a proven recovery point, worker freshness and explicit ownership of incident response before exposing the service.
5. **P15** retain the current repository layout while completing [[13 - Feature Traceability]]. Retire legacy files only after review of replacement evidence, required assets, licenses, backups and owner decisions. Preserve a clean-checkout proof for both repositories.

The next mobile discussion can reuse the HTTP contract, validation fixtures and user journeys. Native secure storage, deep links, push permissions, device networking and native screen design need their own acceptance. They are outside this web release.
