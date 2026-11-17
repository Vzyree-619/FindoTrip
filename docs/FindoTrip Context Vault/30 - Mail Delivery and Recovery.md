# Mail Delivery and Recovery

[[17 - Phase 3 Identity Report]] covers registration and password reset. [[27 - Phase 12 Content and Utilities Handoff]] covers inquiry triage. The Rust repository's `docs/mail-delivery.md` has configuration and the staging checklist.

Schema 18 adds a transactional PostgreSQL outbox. Production requires an HTTPS public origin and Resend sender and API key. Development without provider configuration uses captured mail. Optional inquiry alerts include category, reference, and the authenticated queue link. Email addresses and submitted messages stay in the queue. The frontend and shared native client use the updated Operations DTO to display delivery configuration, pending count, and failures or expirations in the last 24 hours.

The worker uses stable idempotency keys on retries and strips sensitive fields from terminal rows. It expires unsent token mail after token expiry or consumption. The loopback provider fixture exercised a rate limit, successful retry, permanent rejection, expiry, and repeated inquiry submission. Both real web modes verified the development mailbox flow and job status. The production-config smoke used an isolated database and a synthetic key to confirm startup validation and durable enqueue without capture. The schema-18 backup/restore and worker restart rehearsal passed.

The local preview was upgraded from 17 to 18 after a PostgreSQL backup in the backend's ignored `.local-data/` directory. The web proxy reports schema 18 ready and all six worker jobs recorded fresh successful ticks. The preview keeps mail in the development capture.

Hosted staging, real delivery to authorized test inboxes, volume sizing, retention policy, and external monitoring remain open. Phase 7 real Stripe capture and refund are independent acceptance gates.

## Delivery outcomes

Admin Operations distinguishes provider acceptance, rejection, and expired or superseded mail over the last 24 hours. Pending, due and retrying counters show outstanding work. Due and retrying overlap pending. The API retains its earlier combined failure field for existing clients. Fixture checks cover exclusion of older failures and prevent private message content appearing in Operations.
