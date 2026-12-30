# FindoTrip web

The website uses React Router 7 framework mode, React 19, TypeScript and server rendering. The [Rust API and worker](https://github.com/Vzyree-619/findotrip-backend) handle identity, pricing, capacity, media, payment evidence and scheduled work. Shared HTTP transport and validation are in [packages/api-client](../packages/api-client/README.md). The root Remix application is a historical reference.

## Run locally

Use Node 24 and run the commands below in `frontend/`. Keep the sibling `../packages/api-client` directory. Install PostgreSQL 18 and follow the backend README to migrate the database, start the API and start the worker. The current release uses schema **42**.

```sh
npm ci
npm run api:check
npm run dev
```

Open [the local site](http://127.0.0.1:5174). Check [system status](http://127.0.0.1:5174/status) if data is unavailable. The API defaults to port 4000 and PostgreSQL to 5433. The worker processes deferred jobs including hold expiry, reconciliation and notifications.

| Configuration         | Scope                                                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `WEB_PUBLIC_ORIGIN`   | Exact website origin, including port, used for actions, canonical links and sitemaps. Match the API's `APP_PUBLIC_ORIGIN` exactly. |
| `API_INTERNAL_ORIGIN` | Fixed HTTP(S) origin of the Rust API. Omit credentials, path, query and fragment. The default is `http://127.0.0.1:4000`.          |
| `HOST` and `PORT`     | Production listener, defaulting to loopback and 3001. Use the private container network behind the TLS edge for rehearsal.         |

Use `.env.example` for development. Keep database, storage and gateway settings with Rust. For a production preview, restart the backend with its public origin set to `http://127.0.0.1:3001`, then run the following in the web checkout.

```sh
npm run build
API_INTERNAL_ORIGIN=http://127.0.0.1:4000 WEB_PUBLIC_ORIGIN=http://127.0.0.1:3001 PORT=3001 npm start
```

The build produces the server, browser assets and compressed variants. Deploy all of `build/` with `server/` and the locked production dependencies. The [rehearsal guide](../deploy/README.md) covers a non-root container, TLS, restart and cookie checks.

## Try the product

1. Add demo listings on a local database with the backend's `inventory-fixtures` binary. It installs a room calendar, a car and a timed tour. The fixture owner's password is random.
2. Register a new account. With local mail capture enabled, run `cargo run --locked --bin identity-admin -- mailbox person@example.test` privately in the backend checkout for your chosen address. Verify the account on the website. Use a separate verified test account with `identity-admin grant-admin` for administrator tasks. Sign in again after elevation.
3. Search by destination or by dates. Dates and times use Pakistan local time where indicated. A quote expires after five minutes. A hold reserves inventory temporarily. The traveler still needs to submit the request and the provider needs to decide it. Use the backend's offline flow for a local payment check.
4. Open `/workspace` to see upcoming trips, favorites, reviews and privacy actions. A provider applies at `/providers`, edits listings at `/manage`, responds to bookings at `/bookings?provider=true` and checks their statement at `/finance?mine=true`.
5. Staff start at `/admin/overview`. The provider decision queue retains its URL at `/admin`. A dual-role administrator opens the platform ledger at `/finance`. Switching workspaces changes the requested view. Rust checks every permission.

Read [the workflow guide](../docs/FindoTrip%20Context%20Vault/32%20-%20Web%20Workflow%20Guide.md) for task walkthroughs and [the interface guide](../docs/FindoTrip%20Context%20Vault/34%20-%20Web%20Interface%20Guide.md) for page ownership, responsive behavior, chart definitions and empty states.

## Contract changes

Export OpenAPI from the compiled Rust checkout first. Use `BACKEND_OPENAPI_PATH` if the repositories have a different layout. In this directory run the following.

```sh
npm run api:import
npm run api:generate
npm run api:check
```

Commit the snapshot and both generated declarations together. Add response validation and a failing malformed-response test for each new data shape. `app/lib/client.server.ts` separates anonymous reads from cookie-authenticated reads and JSON actions. Actions forward the submitted CSRF token and verify the browser origin. Identity endpoints preserve individual cookies. Browser uploads and event streams use the same-origin API proxy. The client does not store credentials.

## Verification

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run api:check
npm run build
npm run test:proxy
npm audit --audit-level=high
```

Unit tests cover the shared transport, response shapes, dates, navigation, credential separation and failure handling. Proxy tests start temporary development and production web processes with a test upstream. They check streaming, redirects, outage behavior, compressed asset negotiation and the initial discovery payload. For real service coverage, build all backend debug binaries with `cargo build --locked --bins`. Use a dedicated PostgreSQL maintenance database whose test account may create and drop disposable databases. Point `TEST_DATABASE_ADMIN_URL` at it, set `BACKEND_ROOT` to the Rust checkout and set `PSQL_BIN` if psql is outside PATH.

```sh
npm run test:identity
```

This command creates fresh databases and media directories and starts the real API and both web modes on temporary loopback ports. It exercises accounts, role separation, listings, inventory, stays, rentals, tours, support, reviews, finance, exports and recovery. Set `PLAYWRIGHT_MODULE` to a local Playwright entry module and `CHROME_BIN` to an installed Chrome executable to include the production browser journeys. Enable `FINDOTRIP_HYDRATION_LOAD=1` for repeated early keyboard input. The independent `FINDOTRIP_CATALOG_LOAD`, `FINDOTRIP_INVENTORY_LOAD`, `FINDOTRIP_CHAT_LOAD` and `FINDOTRIP_WORKER_LOAD` switches accept `1` for extra local workload checks. The chat check uses 24 simultaneous listeners on two API instances. With Chrome enabled it repeats the measurement across six real conversations, checks each notification against PostgreSQL and checks that providers cannot read another provider's conversation.

The [listing draft checks](acceptance/listing-editor.mjs) exercise all service forms, room focus, invalid-price recovery, discarded edits, a two-tab conflict and a cover change. The vehicle journey keeps its selected photo and private PDF after 201 newer uploads enter the disposable database. Keep [the editor guide](../docs/FindoTrip%20Context%20Vault/34%20-%20Web%20Interface%20Guide.md#listing-editor) alongside changes to these flows.

Set `FINDOTRIP_SCREENS_LOAD=1` with the browser settings for the responsive screen audit. Set `AXE_CORE_PATH` to a local axe-core `axe.min.js` to include both the screen audit and automated accessibility scans. It checks the title, main landmark, heading, private metadata and page width at 320, 768 and 1366 CSS pixels. The smallest and largest sizes also run axe with WCAG A/AA and best-practice rules. Enable `FINDOTRIP_TEXT_LOAD=1` to add increased spacing at 320px and twice the computed text size at 1366px. The checks look for page overflow and clipped controls, headings and definition lists. Inspect forms and real assistive technology separately.

For a repeatable browser comparison, set `WEB_PUBLIC_ORIGIN` to a running local production preview and run `npm run test:performance` with the same Playwright and Chrome settings. Compare builds with identical listings and photos. See [web verification](../docs/FindoTrip%20Context%20Vault/35%20-%20Web%20Verification.md) for the methods and remaining release checks. Local results do not establish hosted performance, live gateway operation or native device compatibility.
