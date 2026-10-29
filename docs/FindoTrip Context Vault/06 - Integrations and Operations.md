---
project: FindoTrip
date: 2026-10-29
tags: [findotrip, context, rewrite]
---

# Integrations and Operations

## Observed versus proposed

| Integration | Observed source behavior | Rewrite requirement |
|---|---|---|
| Stripe | Dependency and settings exist; payment return loader simulates successful charge | Real sandbox checkout adapter, webhook signature verification, reconciliation, failure/retry tests |
| JazzCash | Return loader simulates success and writes completed payment | Merchant configuration, documented signed request/callback flow and test environment; disabled until real adapter passes |
| Offline payments | Cash/bank/mobile-wallet choices and status records | Explicit due/recorded/settled states and authorized evidence/audit |
| Email | HTML/text templates; `sendEmail` logs and reports queued | Provider/SMTP adapter, queued outbox, delivery attempt records, test inbox |
| Cloudinary | Real upload-stream calls for avatar/property edits when configured | One media abstraction, verified upload completion, ownership and cleanup |
| Local media | Some profile/property paths write bytes to `public/uploads` | Local adapter for development; durable object storage for deployment |
| Document/chat/review upload | Several handlers fabricate returned URLs; bytes not stored | Private object keys, safe metadata, signed authorized download, real persistence |
| Google/Facebook OAuth | Strategy/profile fetch code, env-based registration | Maintained OAuth flow/state/PKCE where supported, safe linking, configured callbacks; test before claiming complete |
| Redis | `ioredis` dependency and rate-limit helper path | Optional shared rate limits/presence/event fanout when running multiple processes; not mandatory for first local slice |
| Weather | `weather.tsx` fetches `wttr.in` JSON | Cached timeout-bounded adapter; explicit stale/unavailable response |
| Location suggestions | Nominatim search from server route | Service policy/configuration review, cache and rate limit, bounded query |
| Exchange rates | External exchange-rate fetch plus approximate fallback | Timestamp/source/staleness flag; do not label fallback values as a fresh quote |
| Calendar | ICS string export helper | Escape ICS fields/timezones correctly; external sync is a stub and needs a real adapter if retained |

No merchant, OAuth, mail or storage credentials were exercised. Availability of providers in the intended business jurisdiction is unresolved; vendor configuration is a phase dependency, not a reason to fabricate success.

## Environment ownership

Backend-only configuration: database URL, session/token secrets, mail credentials, OAuth secrets, gateway signing keys, storage credentials, worker settings, rate limit configuration and trusted proxy settings. Frontend config: fixed internal API origin for SSR and permitted public browser settings only. Do not expose secrets through Remix loaders or client build variables.

Legacy variable names were indexed without copying values. Do not reuse example secrets. Config validation must fail clearly on missing required production settings and support explicit disabled integrations in development.

## Jobs and delivery

Rust worker processes transactional outbox records with claim/lease semantics, attempt counters, retry backoff, dead-letter/manual retry and idempotency. Initial jobs: email, hold expiry, payment reconciliation, event delivery and review invitations. Later: report aggregates, scheduled broadcasts, SLA timers and optional external calendar sync.

A committed booking must not be reported as failed solely because email is down. Publish durable side effects after committing state through the outbox, and expose actual delivery status where appropriate.

## Local and deployment topology

Development: PostgreSQL + local object storage/test mail service as needed; Rust API/worker and Remix each have documented start commands. Same-origin dev proxy resolves cookie/SSE behavior. Deployment: two app images plus worker command, managed database, durable object storage, TLS reverse proxy. Exact host/vendor remains open until deployment phase.

Current Jenkins uses `npm run test:run || true`, so failing tests do not stop deployment. It deploys a Node/PM2 application, not a separate Rust architecture. Current Mongo Compose runs a standalone MongoDB instance; transaction-dependent Prisma workflows require a suitable replica set/sharded environment and are not established by that compose file.

New CI must fail on formatting/lint/types/required tests; run migrations against a disposable database; validate OpenAPI/client generation; build each app separately; and verify image health/readiness. Never run destructive reset scripts as deployment migrations.

## Operational acceptance

Health endpoint shows process liveness; readiness checks required infrastructure without dumping secrets. Logs use request/trace IDs and redact credentials/PII. Report job lag/error rates, payment reconciliation failures and inventory conflict metrics. SSE timeouts, buffering, reconnect and idle cleanup are verified behind the actual proxy. Database backups require a demonstrated restore, not a settings toggle. No operational health UI may display generated random values as live measurements.
