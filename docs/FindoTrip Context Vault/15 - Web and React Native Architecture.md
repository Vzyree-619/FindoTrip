---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, architecture, mobile, api]
---

# Web and React Native Architecture

## Current boundary · 30 December 2026

The working web implementation uses React Router framework mode and React 19. See [[33 - Web Architecture and Delivery]] for the current repository map. [The client](../../packages/api-client/README.md) shares generated JSON types, runtime validators, HTTP transport and explicit authorization handling. Web-only navigation, cookie actions, UI controls, service-worker behavior and download handling stay in the web project.

Future native clients should consume explicit page sizes and opaque list continuation fields, preserve money strings, treat the server as the source of actor scope and re-fetch after a permission change. Keep old readers compatible when adding response fields. Test empty, denied, offline, stale and partial pages before adopting the contract in a native screen. Native sign-in, platform storage, permission prompts, background behavior and device verification remain separate work.

## Requirement recorded

The user may build a React Native app using the same backend. The Rust backend must expose the business API independently of Remix. This requirement was added at the start of Phase 2. It changes the authentication/client contract now, before identity implementation begins.

No native app, iOS/Android binary, push delivery or authenticated mobile flow is claimed implemented in Phase 2. This foundation can validate direct HTTP access and framework-neutral client behavior; final compatibility also requires tests on the actual future app/device/runtime.

## One API and domain model

```mermaid
flowchart LR
 Web[Remix web frontend] --> Proxy[Same-origin web API proxy]
 Proxy --> API[Rust /api/v1 JSON API]
 SSR[Remix SSR transport] --> API
 Native[React Native client] -->|Direct HTTPS + bearer| API
 API --> Domain[Shared permissions and domain services]
 Domain --> DB[(PostgreSQL)]
 Contract[Rust OpenAPI export] --> Shared[Generated TypeScript DTOs + shared fetch client]
 Shared --> Web
 Shared --> Native
```

- `/api/v1` is the public client-independent resource surface; no required Remix data-response format, HTML redirect, browser cookie or server-render context for native clients.
- All business permissions, pricing, inventory, transitions and persisted data remain in Rust.
- `packages/api-client` contains pure TypeScript/fetch transport and generated types, without React/Remix/Node-specific runtime dependencies. Frontend reexports this implementation; the future native app can link/package it.
- Frontend and shared-package schema copies come from the same Rust OpenAPI export. Generation writes both; drift checks validate both. The native app pins a contract/client revision and upgrades through reviewed release changes.
- Direct native calls do not require CORS permission. A separate browser origin would need a configured explicit origin allowlist; unrestricted credentialed CORS is not part of this design.

## Authentication decision — implement in Phase 3

| Client | Transport | Session behavior |
|---|---|---|
| Browser/Remix | HttpOnly host-only cookie, Secure in production | Server-owned revocable session, rotation, unsafe-method origin/CSRF protection, safe SSR forwarding |
| React Native | `Authorization: Bearer <access-token>` | Short-lived opaque access token and device-scoped rotating refresh session |

Both transports resolve to the **same principal, account state, roles and ownership policies**. Browser/native is not a trusted role, and a client ID/platform label never grants permission. Reject ambiguous requests that supply both credential families. CSRF protection applies to ambient cookie credentials; a mobile bearer path must not require browser-only `Origin`/cookie state.

Proposed Phase 3 native operations:

- `POST /api/v1/auth/mobile/login` — normal credential validation plus native session issuance.
- `POST /api/v1/auth/mobile/refresh` — single-use rotation, atomic replay detection/family revocation, no browser cookie requirement.
- `POST /api/v1/auth/mobile/logout` — revoke refresh family/device session and associated access tokens according to policy.
- `GET/DELETE /api/v1/me/sessions[/{id}]` — account-owned session/device management across clients.

Store only hashes of opaque credentials. Define access/refresh expiry, rotation/replay handling, concurrent refresh behavior, lost-response retries, account suspension and session revocation in tested domain rules. Do not implement a half-working token endpoint during foundation verification.

The shared client supports explicit web SSR cookies OR an access-token getter. It does not persist credentials, silently refresh tokens, or retry mutations. Tokens can rotate without reconstructing the client. Native bearer mode omits ambient cookies.

## Native storage and OAuth

Keep the short-lived access token in memory where practical; store refresh credentials using platform-backed secure storage (Keychain/Keystore through the selected library), never plaintext AsyncStorage. Native bundles contain no backend/gateway/OAuth client secret. [React Native security documentation](https://reactnative.dev/docs/security).

When external OAuth is implemented, use an external/system browser and Authorization Code + PKCE, with state verification, registered app/universal links and an allowlisted redirect URI. Native apps are public clients. OAuth account linking uses verified provider subjects, not an arbitrary email typed into the app. [RFC 8252](https://www.rfc-editor.org/info/rfc8252/), [OAuth security best current practice](https://www.rfc-editor.org/rfc/rfc9700/).

## Portable network and data contract

- API responses are plain JSON with versioned resources, safe errors, request IDs and explicit 401/403/409/422/429 behavior; API does not redirect clients to web login pages.
- UTC ISO-8601 instants; local service dates plus named timezone; opaque UUID strings.
- For future money DTOs, represent `bigint` minor units as **decimal strings** with a currency code, e.g. `{ "currency": "PKR", "amount_minor": "125000" }`, to avoid JavaScript integer precision loss. The backend performs all arithmetic. Finalize this before pricing/finance phases.
- Cursor pagination, idempotency keys and client message IDs work identically for web and native. Network retries cannot create duplicate bookings/payments/messages.
- Uploads accept platform-neutral multipart or signed-upload flows with explicit content metadata. Never require a DOM `File` object inside Rust JSON DTOs. Native media URI handling belongs in the app adapter.
- Signed media access, expiry/error states and list visibility follow the same backend permissions.
- Push/APNs/FCM device registration is a future notification adapter, not required to use the core API. Native realtime needs a bearer-capable SSE/fetch adapter or WebSocket transport in the communication phase; browser `EventSource` alone is insufficient as a native authentication design.

## Runtime/network acceptance

Direct foundation API tests must work with no browser cookie or Origin. Shared-client tests verify bearer-header transport, updated token retrieval, omitted cookies, error handling and deadlines. These public endpoint tests do not prove authenticated backend sessions, which are implemented in Phase 3.

Native runtimes must support `fetch`, `URL`, `AbortController` and timers, or inject tested adapters. The shared client avoids `AbortSignal.timeout` because it is not universal. Native redirect behavior varies; the injected adapter must reject redirects before credentials can reach another origin. Do not claim a post-response redirect check can undo a leaked header.

A device needs a reachable HTTPS API hostname; `127.0.0.1` means the device itself. Development LAN/emulator configuration is explicit, with deliberate backend binding/firewall/TLS choices. Never disable platform TLS protections as a production solution.

Future mobile acceptance includes real iOS/Android builds, secure storage/refresh/logout, OAuth callback links, expired/revoked sessions, interrupted uploads, offline/reconnect/idempotency, push token lifecycle and direct API parity with web journeys. Major API changes require `/api/v2` or a documented compatibility policy so installed app versions continue to work.

## Compatibility policy for installed native versions

Keep `/api/v1` stable. Prefer additive optional fields; do not rename/remove fields, change scalar encodings, alter currency/date semantics, or repurpose status codes without a versioned migration. Clients need an unknown-value fallback before new enum values are introduced. Document deprecations and keep a supported-version window for app-store rollout delays. Breaking contracts require a new major API version or an explicitly agreed migration strategy.

Mobile token refresh must be coordinated so concurrent calls do not consume a rotating refresh token twice. Mutating operations retain their idempotency key across retries. Network reconnect/refresh behavior must not silently duplicate a booking, charge or message. Token refresh failure prompts reauthentication without discarding an already confirmed server-side operation.

API contracts are separate from web page routes and platform UI components. React Router handles the approved web framework; React Native needs its own views/navigation but shares API DTOs, auth principles, validation contracts and server-side domain rules. The existence of a shared TypeScript transport is not a claim that the web's React DOM components can run unchanged on mobile.

## Implemented Phase 3 update — 2 November 2026

The browser cookie/CSRF principal, native opaque login/rotating refresh/replay revocation, session ownership, reset and provider capability checks described as future work above are now implemented. The earlier sections preserve the foundation design rationale; read [[17 - Phase 3 Identity Report]] and backend `docs/identity-contract.md` for authoritative endpoint names, lifetimes, concurrency/lost-response rules and limits. The shared client now exposes these operations. OAuth/PKCE, actual iOS/Android application builds/storage/networking and production real-mail/retention remain later gates.
