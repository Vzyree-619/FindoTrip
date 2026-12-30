# FindoTrip deployment rehearsal

The web and Rust repositories build independently. The web image runs the production React Router server as the Node image's non-root user. The Rust image runs as UID 10001 and contains the API, worker, and explicit database command. Docker inputs use pinned base image digests and the repository lockfiles.

## Build and run on a Docker host

Run from the web repository with the Rust repository checked out separately. Use [the operator runbook](RUNBOOK.md) for the migration window, rollback, escalation and release checklist.

```sh
docker build -f frontend/Dockerfile -t findotrip-web:rehearsal .
docker build -t findotrip-backend:rehearsal "$BACKEND_ROOT"
docker compose -f deploy/compose.rehearsal.yaml config --quiet
docker compose -f deploy/compose.rehearsal.yaml up -d
docker compose -f deploy/compose.rehearsal.yaml ps -a
```

Set `BACKEND_ROOT` to the absolute path of the Rust checkout. Only Caddy publishes a port, at `127.0.0.1:3443`. The rehearsal has its own PostgreSQL and media volumes. Both Rust processes wait for the migration to finish. The API uses the development capture with the HTTPS rehearsal origin. The API and worker share the internal database network and have no provider egress in this configuration.

Once Caddy has started, copy its local CA certificate to a temporary directory and pass it directly to curl:

```sh
rehearsal_ca="$(mktemp -d)/root.crt"
docker compose -f deploy/compose.rehearsal.yaml cp edge:/data/caddy/pki/authorities/local/root.crt "$rehearsal_ca"
curl --cacert "$rehearsal_ca" -fsS https://localhost:3443/api/v1/health/ready
curl --cacert "$rehearsal_ca" -fsS https://localhost:3443/catalog
docker compose -f deploy/compose.rehearsal.yaml logs --tail 30 migrate api worker
```

Readiness should report the schema version declared in the backend checkout’s `src/database.rs`. If the certificate has not appeared yet, check the edge logs and retry the copy. The configuration disables automatic trust-store installation. Keep the CA private key and rehearsal volumes local. Use `docker compose -f deploy/compose.rehearsal.yaml down` to stop the stack. Add `--volumes` only to discard this rehearsal's database, media, and CA.

## Automated smoke check

With both rehearsal images built and port 3443 free, pass the expected schema version from the backend checkout to the smoke script. For the current backend checkout, run `bash deploy/smoke-rehearsal.sh 42`. It uses a separate Compose project, trusts the rehearsal CA for its requests, and checks API readiness, catalog rendering, and twelve recent successful worker jobs. It registers and verifies a synthetic traveler using the disposable mailbox, checks Secure and HttpOnly cookie attributes, and calls the authenticated API. It prints Compose logs on failure and removes its containers and volumes on exit. Run this before starting the manual rehearsal, which uses the same port.

## Staging handoff

1. Deploy the web, API, and worker as separate services. Supply secrets at runtime. Set `WEB_PUBLIC_ORIGIN` and `APP_PUBLIC_ORIGIN` to the same external HTTPS origin, including any non-default port. Set `API_INTERNAL_ORIGIN` to the private API listener.
2. Keep Node behind the trusted TLS edge. The edge should accept only the public hostname and overwrite incoming forwarding headers. The web server uses the configured HTTPS origin for action URL reconstruction. Set the edge upload cap to 5 MiB, preserve response streaming, and allow the 120-second chat stream lifetime. The rehearsal Caddyfile uses native SSE forwarding. [Caddy proxy transport](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).
3. Use a real certificate and a private PostgreSQL service. Configure restricted durable media storage and provider egress for mail and payments. The Rust runtime requires a writable media volume owned by UID 10001 when local media storage is used.
4. Back up the database and corresponding media before migration. Run the image's `db migrate` command once with the intended migration credentials, then `db check`. Start API and worker with matching versions. Confirm public readiness and the signed-in account, catalog and upload paths. Inspect worker freshness in Admin Operations.
5. Verify mail inbox delivery, authorized payment sandbox capture/refund, recovery, and rollout rollback in staging. Keep the staging rehearsal isolated from live accounts and gateways.

Each repository has an image check in CI. The cross-repository rehearsal runs on a Docker host. On 30 December 2026 the local Linux rehearsal passed at schemas 41 and 42 with twelve worker jobs. Cargo registry timeouts required a build-only cache of lockfile-verified crates for the release build. The final Rust runtime contains the same three executables and certificate bundle. The public edge check in `check-render.mjs` verifies HTTPS canonicals, immutable Brotli assets and the signed-in and anonymous versions of the same private URL.

Allow a maintenance window when migrating an existing schema 40 or 41 database. The two regular index builds in 41 and the partial submission index in 42 can block writes. Use the [coordinated recovery procedure](https://github.com/Vzyree-619/findotrip-backend/blob/main/docs/database-recovery.md) before pointing any new service at shared data.

The rehearsal gives the API 150 seconds to stop so its 120-second chat streams can drain, the worker 30 seconds for its bounded jobs, and Node 15 seconds for its ten-second shutdown deadline. The automated check restarts API, worker and web, then verifies the previously issued session still authenticates.

After restart, the automated check requires twelve successful worker observations newer than a database timestamp taken before restart. Existing health rows cannot satisfy this check. The script allows 30 seconds for the worker to report those observations.

The smoke check logs out with the session's CSRF token after restart and verifies that the saved session cookie receives 401 from the API. This checks server-side revocation even when a client retains the old cookie.

Before logout, the smoke script submits an invalid CSRF token, requires HTTP 403, and checks that the session still authenticates. It then submits the correct token and checks revocation.

The script compares readiness with the expected schema argument to detect an older backend image. Its temporary cookie and response files use owner-only permissions. PostgreSQL checks run without interactive startup files and stop on SQL errors.

The rehearsal edge grants NET_BIND_SERVICE for the Caddy executable and DAC_READ_SEARCH so it can read the mounted configuration on filesystems with restrictive checkout permissions. Its published port remains loopback-only.
