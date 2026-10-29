# Generated foundation contract snapshot

This JSON document is imported from the backend's compiled Rust OpenAPI export. It replaced the hand-authored Phase 1 draft during Phase 2. `app/api/schema.d.ts` and `../packages/api-client/src/schema.d.ts` are both generated from this same snapshot.

After a reviewed backend contract change:

```sh
npm run api:import
npm run api:generate
npm run api:check
```

Backend CI checks compiled Rust export drift. Frontend CI checks generated type drift for web and shared/native use. Authentication scheme metadata describes the Phase 3 cookie/native-bearer design; it does not implement login/refresh endpoints. Current implemented routes are public health/readiness/version only.
