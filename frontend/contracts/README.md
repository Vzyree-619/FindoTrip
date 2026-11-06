# Generated foundation contract snapshot

This JSON document is imported from the backend's compiled Rust OpenAPI export. It replaced the hand-authored Phase 1 draft during Phase 2. `app/api/schema.d.ts` and `../packages/api-client/src/schema.d.ts` are both generated from this same snapshot.

After a reviewed backend contract change:

```sh
npm run api:import
npm run api:generate
npm run api:check
```

Backend CI checks compiled Rust export drift. Frontend CI checks generated type drift for web and shared/native use. Phase 3 now documents implemented browser/native identity, rotating refresh, account/session operations and provider enrollment/review with concrete DTOs and safe error envelopes. Public health/readiness/version remain available. Read the backend identity contract for Origin/CSRF, token lifetime/replay, mail and production limits.

Phase 4 also includes implemented typed listings/rooms, provider profiles, revision actions, catalog pages and raw media upload/completion. The backend catalog contract documents numbered pagination, price/rating semantics and private storage rules.
