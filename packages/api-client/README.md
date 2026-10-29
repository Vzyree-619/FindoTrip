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

The current endpoints are public foundation health/version endpoints only. The client can transport a bearer token, but **backend bearer authentication and refresh endpoints are Phase 3 work**, not an existing capability. Web SSR can pass an explicit cookie instead. Selecting cookie and bearer transports together is rejected; native bearer requests omit ambient cookies.

Token acquisition/refresh/revocation belongs to the auth layer. Never embed a client secret or save refresh tokens in AsyncStorage. A future native app should use the platform's secure credential storage. The package never persists or logs credentials and does not automatically retry mutations or refresh tokens.

`schema.d.ts` is generated from the same OpenAPI document as the frontend; `frontend/npm run api:generate` writes both copies and `api:check` detects drift. Frontend CI must check out the `packages/` directory along with `frontend/`.

Development currently imports the package's TypeScript source directly. A future mobile workspace can link it as a local dependency and configure Metro watch folders/resolution; actual iOS/Android builds and device networking are part of mobile-app acceptance, not proven by a web build. A release package/build pipeline can be added when that app exists.

Native fetch adapters must implement abort signals and must reject redirects **before** forwarding credentials to another origin. Node/browser tests exercise this requirement; native fetch behavior is platform-dependent and needs device tests or a native adapter with redirects disabled. Production API endpoints must not redirect authenticated requests. Use a reachable HTTPS API origin on devices, not the development computer's loopback address.
