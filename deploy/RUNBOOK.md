# FindoTrip release and on-call runbook

Applies to the server-rendered web app, the Rust API and worker, PostgreSQL and the media store. Use [local HTTPS rehearsal](README.md) before the first staging deployment. The rehearsal runs in test mode with a captured mailbox. It has no production hostname, live merchant credentials or hosted backups.

## Release record

Record these items in the private release log before opening a maintenance window. Leave deployment on hold if a required recovery point, release owner or intended environment cannot be identified.

| Owner | Evidence to record |
| --- | --- |
| Release lead | Environment, change window, web and API revisions, image digests, schema before and after, migration duration on a restored staging copy, decision to proceed or reverse |
| Database and storage operator | Database and media snapshot references, recovery timestamp, restore owner, tested access grants, spare disk, restore time, agreed loss and recovery limits |
| Product and finance | Payment methods allowed, settlement responsibility, unsettled captures and refunds, test evidence, merchant support contact and callback retry procedure |
| On-call engineer | Incident channel, secondary contact, alert destinations, deployed health checks and access to redacted logs, worker dashboard and previous images |

Retain references to secrets in the release system. Keep values, cookie headers, backup contents, payment references and customer data out of this log. Only the operator responsible for the target platform should set runtime credentials.

## Build and stage

1. Build from the recorded revisions using the two Dockerfiles and lockfiles. Tag by immutable revision or image digest in the release system. Test the exact images. Run the web server as the Node image user and the Rust commands as UID 10001. Ensure local media is writable by that UID when selected.
2. Provision PostgreSQL and storage privately. Use separate migration and runtime grants. Verify that the API and worker have the expected database and media access. Keep the database, API listener and worker off public ports. The browser connects through the web origin.
3. Set the same public HTTPS origin for web and API, including any non-default port. Configure the internal API origin to the private listener. Confirm edge host validation, forwarded scheme and host, the upload limit, long-lived stream delivery and connection draining. Do not accept public forwarding headers as configuration.
4. Keep test and production credentials separate. Configure provider egress deliberately. Validate the email sender and a test inbox, object access, geocoding and approved sign-in callbacks in staging. Keep unconfigured features visibly unavailable. Use the [backend configuration](https://github.com/Vzyree-619/findotrip-backend#local-setup) for variable names.
5. Rehearse the failure path. Stop a worker with a known pending job, restart it, verify a single delivery, restart again and compare the original receipt. Test rollback with a disposable database and matching media. Record actual restore and drain durations.

## Migrate and verify

Schema 41 adds two ordinary indexes on bookings and booking events. Schema 42 adds the partial index on booking submission time. All three can block writes. An upgrade from 41 creates only the last index. Test the lock window with representative data. A booking-hold pause alone leaves other writers active.

1. Drain sessions and active uploads, then stop API and worker writes. Allow existing streams to end. The local stop budgets are 150 seconds for API, 30 for worker and 15 for web. Recheck outstanding payment callbacks and due jobs.
2. Follow [database recovery](https://github.com/Vzyree-619/findotrip-backend/blob/main/docs/database-recovery.md). Take a consistent database archive and corresponding media snapshot. Restore into a fresh private database and read a representative protected image before proceeding.
3. Run the candidate backend image once with command `db migrate`, then run `db check`. Verify schema 42, three ready and valid indexes, application grants and sampled row counts. On failure keep traffic closed and preserve migration logs.
4. Start the matching API, worker and then web. The API must support all new response fields consumed by web. Keep the matching artifacts and older recovery point available through verification. Open the platform report, provider breakdown and an approved provider’s personal report with separate test accounts. Check a filtered export and the denied paths before opening traffic.
5. Use the public hostname and internal service endpoints from their intended networks. The readiness payload must report `ready` and the candidate schema. The status path is `/status`. The machine endpoints are `/api/v1/health/live` and `/api/v1/health/ready`.
6. Confirm authenticated access, email verification, logout and rejection of the old session, including after a restart. Check that anonymous visitors cannot retrieve a private booking, voucher, payment record, export or attachment. Inspect private cache headers and public metadata through the actual edge.
7. Run a controlled trip for each service in staging. Verify price, allocation, receipt, cancellation or completion, a provider action and the staff queue. Confirm the affected dates and ledger entries. Check a real test-gateway charge and refund independently with the merchant. Do not use live payment instruments in the rehearsal.
8. Check all expected jobs in `/admin/operations`. Record freshness, outcome and due backlog. Confirm real alert delivery to the on-call destination. Test restart with an outstanding job. Record what changed and who approved opening traffic.

## On-call triage

| Signal | First checks | Containment and evidence before recovery |
| --- | --- | --- |
| Readiness fails or SSR returns an error | Compare edge, Node and API health, internal origin, schema and database connections. Look up the request ID in `/admin/requests` within 24 hours. | Keep unhealthy replicas out of rotation. Preserve the failure time and redacted error category. Readiness and a public catalog request must recover. |
| Session, login or action failures | Check public origin equality, forwarded scheme, cookie attributes, CSRF and clock. Compare a fresh session with a revoked one. | Stop the rollout on cross-account visibility. Restrict affected endpoints and involve the incident and privacy owners. Recheck anonymous, owner and unrelated sessions before resuming. |
| Stale worker or increasing due queue | Check the failed job, oldest due item, provider configuration, retries and worker logs. Separate delayed jobs from overdue work. | Restore the dependency, then allow idempotent work to resume. Verify durable delivery and decreasing backlog. Investigate terminal items separately. |
| Availability disagreement or oversell | Match service, resource, dates, quantity, quote revision, holds and expiry. Inspect conflicting allocations. | Pause new holds in Settings with a reason when appropriate. Preserve existing bookings. Reconcile affected allocations before reopening. |
| Paid externally but pending locally | Match the processor event, recorded payment, entitlement, refund job and balanced entries. Check webhook delivery and retry state. | Involve finance. Prevent duplicate capture, refund or payout. Preserve immutable evidence, reconcile through supported commands and rerun the statement. |
| Missing media or unintended disclosure | Check object version, ownership, approval, publication and thumbnail status. Compare the restored storage snapshot to its database references. | Restrict the affected content. Restore only verified media versions and test both public and private paths. |
| Slower discovery or lost search visibility | Compare HTML, asset bytes, LCP element, status code, canonical, robots and sitemap at the public origin to the last known build. | Reverse an isolated web regression if the previous client supports the API. Repeat the cold-browser comparison and inspect real traffic after recovery. |

## Rollback and reopening

If only web changed and the previous web client is compatible, restore its image and verify against the running API. For a schema change, never point an older binary at an incompatible schema or edit the marker to make it start.

**Before new writes**, keep writers stopped, switch to the verified recovery database and matching media, start the previous compatible images and repeat the smoke checks. **After new writes**, preserve the current state first. Identify new accounts, uploads, bookings, payments and callbacks. Reconcile the missing interval with the database operator and finance. Prefer a forward repair when a snapshot switch would discard valid work. Only reopen once access, balances, availability and job freshness reconcile.

After the incident, record the impact window, confirmed cause, actions, receipts checked, unresolved work and the owner for each follow-up. Remove temporary synthetic accounts according to the target environment's process. Keep evidence private.

## Outstanding external work

The target host, network policy, database and media restore, operational paging and rollback still require a hosted rehearsal. Real inbox delivery, merchant eligibility, collection and settlement rules, authorized test credentials, provider callbacks, legal text and retention decisions need their owners. Confirm rotation of the historical legacy credential with the account owner. No credentials are required in a Git commit. See [acceptance evidence](../docs/FindoTrip%20Context%20Vault/35%20-%20Web%20Verification.md) and [the phase plan](../docs/FindoTrip%20Context%20Vault/09%20-%20Implementation%20Plan.md).
