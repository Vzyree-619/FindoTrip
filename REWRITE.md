# Working on FindoTrip

The web branch on GitHub is `revamp`. The separate [Rust repository](https://github.com/Vzyree-619/findotrip-backend) uses `main`. Changes to a shared response need matching contract snapshots and tests in both checkouts. See the [architecture review](docs/FindoTrip%20Context%20Vault/33%20-%20Web%20Architecture%20and%20Delivery.md) and [current verification](docs/FindoTrip%20Context%20Vault/35%20-%20Web%20Verification.md).

## Follow one request

1. Start with [the route map](frontend/app/routes.ts) and [root document](frontend/app/root.tsx). Public discovery and authenticated workspaces load independent modules. The dashboard chooses navigation using the validated viewer and the current URL.
2. A route loader reads from Rust through [the server client](frontend/app/lib/client.server.ts). A form action maps submitted fields to a typed command. Identity responses preserve each Set-Cookie header. Browser uploads and streams go through the same-origin [web server](frontend/server/index.mjs).
3. The [shared client](packages/api-client/src/index.ts) validates responses at runtime and exposes generated types. The API authorizes the actor and applies domain rules. The worker handles delayed effects. Neither database credentials nor payment keys belong in web bundles.
4. When changing a response, export the Rust OpenAPI document, run the three [contract commands](frontend/README.md#contract-changes) and add malformed and denied cases. Deploy an additive API before the web release that needs it. Keep existing mobile consumers in mind.

## Where to make a change

| Area | Web entry points | Server owner |
| --- | --- | --- |
| Discovery, search and media | `routes/explore.tsx`, `routes/date-search.tsx`, `components/listing-detail.tsx`, `lib/discovery.ts` | Catalog, media and inventory |
| Inventory through payment | `routes/availability.tsx`, `lib/{inventory,bookings,finance}.server.ts` | Inventory, booking and finance |
| Sign-in and saved trips | `lib/account.server.ts`, `routes/workspace.tsx`, `routes/review-queue.tsx` | Identity and workspace |
| Dashboard and operations | `routes/dashboard-layout.tsx`, `lib/workspace-navigation.ts`, `routes/admin-overview.tsx`, `routes/admin-reports.tsx` | Administration, reports and finance |
| Chat, tickets and notifications | `routes/chat.tsx`, `routes/tickets.tsx`, `routes/support.tsx`, `routes/announcements.tsx` | Chat, support and worker |
| Appearance and interaction | `styles.css`, `styles/`, `components/` | Web only |

Paths above are relative to `frontend/app/`. Run web commands in [frontend](frontend/README.md). The older root Remix and Prisma sources remain available for the [feature reconciliation](docs/FindoTrip%20Context%20Vault/13%20-%20Feature%20Traceability.md). Keep legacy uploads, database code and credentials outside the new app. Legacy retirement still requires explicit review. Mobile UI and device testing are separate work.
