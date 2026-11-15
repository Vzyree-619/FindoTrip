# FindoTrip clean rewrite

The legacy Remix application in `app/` remains a feature reference. New applications are separate:

- Web: [`frontend/README.md`](frontend/README.md), using the user-approved React Router 7 framework-mode upgrade from Remix 2.
- Rust API: `/Users/fidaali/Findo Trip Backend/README.md`.
- Shared web/native client: [`packages/api-client/README.md`](packages/api-client/README.md).
- Obsidian context: [`00 - Context Wall.md`](docs/FindoTrip%20Context%20Vault/00%20-%20Context%20Wall.md).
- Current handoff: [`12 - Phase Ledger and Handoff.md`](docs/FindoTrip%20Context%20Vault/12%20-%20Phase%20Ledger%20and%20Handoff.md).

Phase 1 delivered source. Phase 2 installed the tools, generated real contracts/locks, built both applications and verified the real API/database/proxies and outage recovery. Phases 3–4 add real browser/native identity, provider enrollment, typed service listings/rooms, revision-based review/publication, private media and public catalog/gallery/provider pages. Read the Phase 4 report for all 43 passing tests and actual storage/deployment/mobile limits.

Run new web commands from `frontend/`, backend commands from its sibling folder. Root npm commands still belong to the legacy app. Existing legacy package manifests/lockfiles and application source remain unchanged. No legacy route compatibility layer or production deployment is assumed.

The user controls phase progression. Read the ledger and stop after each phase report; the next phase is Phase 7.

Phase 5 is complete: explicit inventory, scheduling, authoritative pricing, five-minute immutable quotes, provider/customer calendars and date-aware matching. Read [the Phase 5 report](docs/FindoTrip%20Context%20Vault/20%20-%20Phase%205%20Verification%20Report.md) for 59 passing tests/journeys and remaining deployment/mobile gates. Phase 6 is also complete. Complete an authorized phase fully before reporting; await user instruction between phases.

Phase 6 adds durable booking holds, checkout, provider operations, customer history, cancellation entitlement and in-app notifications. The API uses schema 5 and the worker handles hold expiry and notifications. Payment is offline until Phase 7. See the [Phase 6 report](docs/FindoTrip%20Context%20Vault/21%20-%20Phase%206%20Booking%20Report.md).

Phase 7 adds a schema 6 finance ledger, hosted Stripe test Checkout, offline evidence, refunds, payout records and finance screens. Local verification is complete. Real sandbox capture and refund require configured test credentials. See the [Phase 7 finance report](docs/FindoTrip%20Context%20Vault/22%20-%20Phase%207%20Finance%20Report.md).

Phase 8 adds the customer workspace, favorites, booking vouchers, verified reviews/ratings, typed settings, and privacy requests on schema 7. See the [Phase 8 report](docs/FindoTrip%20Context%20Vault/23%20-%20Phase%208%20Workspace%20Report.md).
