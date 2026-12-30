# FindoTrip shared API client

Framework-neutral TypeScript and `fetch`, with no React, Remix, DOM access, database code, Node runtime imports, or stored credentials. Both web and future React Native applications use the same versioned Rust JSON API and generated DTOs. Node/browser/native-specific fetch adapters can be injected.

```ts
import { createApiClient } from "@findotrip/api-client";
const api = createApiClient({
  origin: "https://api.example.test",
  accessToken: () => currentAccessToken, // native: short-lived token held in memory
});
const status = await api.live();
```

Use the client for health, identity, enrollment, listings, inventory, bookings, finance, traveler, moderation and staff operations. The transport lives in `src/index.ts`. Runtime checks live under `src/validation/` in common, identity, marketplace, workspace and administration modules. A generated type describes a payload at compile time. A validator checks the JSON that actually arrived. Web SSR can pass an explicit cookie instead. Selecting cookie and bearer transports together is rejected; native bearer requests omit ambient cookies.

The listing validators in [listings.ts](src/validation/listings.ts) enforce the service-specific shapes for details, lists and inventory. `catalog()` and `listing()` expect published, approved rows without decision history or private credential references. The private vehicle response instead needs a valid credential ID. The upload list contains at most 200 recent objects. Editing clients must retain older selected IDs from the owned listing and send the desired cover first. Rust rechecks file ownership and purpose on every save.

Use `requestReport("listings", filters)` for a provider’s own listings and `requestReport("providers", filters)` for staff comparisons. Supply offset-bearing `from` and `to` instants and optional `kind`, `waiting` and `after` values. Pass `next_after` unchanged to continue the same query. The server selects the account scope. The client verifies the grouping, period, visible fields, totals and oldest waiting references before rendering.

Use `adminAudit(new URLSearchParams({ category: "settings" }).toString())` for an administrator's activity page. Read the supported actions from `data.groups`. The optional `actor` is an account ID or `system`, and `subject` is an affected record ID. Supply both `from` and `to` with timezone offsets for a half-open interval of up to 93 days. Keep `next_before` as a string and pass it as `before` with unchanged filters. An inclusive `through` ID can limit later insertions. The [history validator](src/validation/audit.ts) checks active filters, ID order, timestamps and the allowed event fields.

Token acquisition/refresh/revocation belongs to the auth layer. Never embed a client secret or save refresh tokens in AsyncStorage. A future native app should use the platform's secure credential storage. The package never persists or logs credentials and does not automatically retry mutations or refresh tokens.

`schema.d.ts` is generated from the same OpenAPI document as the frontend; run `npm run api:generate` and `npm run api:check` from `frontend/` to write and check both copies. Frontend CI must check out the `packages/` directory along with `frontend/`.

Development currently imports the package's TypeScript source directly. A future mobile workspace can link it as a local dependency and configure Metro watch folders/resolution; actual iOS/Android builds and device networking are part of mobile-app acceptance, not proven by a web build. A release package/build pipeline can be added when that app exists.

Native fetch adapters must implement abort signals and must reject redirects **before** forwarding credentials to another origin. Node/browser tests exercise this requirement; native fetch behavior is platform-dependent and needs device tests or a native adapter with redirects disabled. Production API endpoints must not redirect authenticated requests. Use a reachable HTTPS API origin on devices, not the development computer's loopback address.

## Native authentication lifecycle

Use an unauthenticated client for registration, native login, verification/reset and refresh, and a separate authenticated client for protected APIs:

```ts
const auth = createApiClient({ origin: apiOrigin });
let pair = (
  await auth.mobileLogin({ email, password, device_name: "My phone" })
).data;
const api = createApiClient({
  origin: apiOrigin,
  accessToken: () => pair.access_token,
});
const profile = await api.me();
// Coordinate exactly one refresh request per device. Persist the NEW refresh token securely.
pair = (await auth.mobileRefresh(pair.refresh_token)).data;
await api.logout(); // revokes this device family; clear local credentials too
```

Access expires after 10 minutes; the device family after 30 days absolute. Refresh rotates both tokens; old access is retired. Reuse of a consumed refresh token revokes the whole device family, including the winning response in a concurrent refresh race. There is no lost-response retry grace period: prompt for sign-in if the response is lost. The package does not coordinate refresh or persist either token; those responsibilities belong to the future native application. Only perform automatic retries where a documented operation/idempotency contract permits them.

Web SSR may supply a `cookie` and `csrfToken` getter; cookie mutations also need an exact configured Origin, so the web server uses its dedicated fixed-origin action adapter and forwards separate Set-Cookie values. This generic native client deliberately does not manufacture browser Origin headers. Browser UI talks through its web action/proxy. Unknown identity enum values remain strings so future native UI can present a fallback.

See the backend `docs/identity-contract.md` and vault `17 - Phase 3 Identity Report.md` for endpoint details, permission/retention decisions, limits and test results. See the current identity and mail contracts before adding an adapter. Native UI and real device testing remain open.

## Catalog and media (Phase 4)

The client now exposes `catalog`, `listing`, `provider`, owned listing reads/create/update/actions, admin list/review, upload metadata/initiation, `uploadBytes(id, Uint8Array)` and completion. The same endpoints and generated DTOs serve web and future mobile. All amounts remain decimal-string minor units; listing rates are informational PKR base rates. Obtain a quote before checkout.

Upload metadata includes purpose, declared MIME and byte size. Send raw bytes exactly once, then complete validation. Attach only your completed listing images; private provider PDFs remain separate and access-controlled. No DOM File object or bucket secret enters the backend contract. Use an appropriate request timeout for image/storage latency (the web upload control uses 30 seconds); the package does not automatically retry mutations or refresh credentials.

Listing writes/commands require `expected_revision`. Edits invalidate publication/approval. Read the backend catalog contract for visibility, limits, numbered pagination, ratings and S3/local storage policy. Actual native byte-adapter/device tests remain required; the Node transport test proves standard fetch Uint8Array handling, not every iOS/Android networking implementation.

## Inventory and quotes (Phase 5)

Methods: `inventoryConfig`, `configureInventory`, `providerCalendar`, `inventoryResources`, `calendar`, `availability`, `alternatives`, `searchAvailability`, `createQuote`, `quote`. Requests use generated DTOs; UTC RFC3339 instants work for native clients. Prices are minor-unit decimal strings. Owned immutable quotes expire after five minutes and report configuration changes. A quote is not a reservation. `ApiResponseError` preserves safe status/code/request IDs, including owner-only expired quote status 410.

## Bookings

Use `createHold`, `booking`, `bookings`, `changeBooking` and `bookingNotifications` with the generated types. Keep a stable idempotency key for each hold or action and reuse it when retrying that exact request. The API returns current booking state, available actions and original quote amounts as decimal strings.

## Payments and finance

Use `payment`, `startCardCheckout`, `submitOfflinePayment`, `requestRefund`, `financePage` and `financeAction`. The original `finance()` endpoint retains its provider balance semantics. Open the Stripe test checkout URL externally, then read payment status again. A return or deep link alone does not confirm payment. Retain the original idempotency key when retrying a refund, payout or finance action. Values are PKR minor-unit decimal strings.

## Customer workspace

Use `workspace`, `saveSettings`, `setFavorite`, `reviews`, `review`, `exportPrivacy` and `requestDeletion`. The review command uses the private booking ID for author/provider/admin actions and the public review ID for reporting. Upload review photos as `review_photo` using the existing upload flow. The privacy export is returned in the reauthenticated request and has no reusable download link.

## Reading a dashboard

- `adminOverview(7 | 28 | 90)` reads a single snapshot. Each booking belongs to its creation day in Pakistan. The five queue counts are current across all dates. Treat zero as a real value and a failed read as unavailable.
- `adminEnrollments({status, before, limit})` filters decisions on the server. Carry the opaque cursor into the next page and reset it when the status changes.
- `workspace(true)` requests traveler-only data for the personal workspace. `providerReviews("unanswered" | "replied" | "all", after)` is scoped to the provider. `adminReviews("pending" | "hidden", after)` is permission-checked separately. Keep private report evidence out of public and provider data.
- `financePage("ledger" | "payouts" | "disputes", {state, before, mine})` returns totals for the selected scope, alongside a bounded page. A provider who is also an administrator passes `mine: true` for personal records. Reset the cursor when switching scope, section or filter. Keep signed minor units as decimal strings until exact formatting.
- Treat validation failure as an error, even if an upstream HTTP response was successful. Do not reuse a previous user's result, a stale permission decision or a fabricated fallback. Avoid logging response bodies, account mail, tokens and cookies.
