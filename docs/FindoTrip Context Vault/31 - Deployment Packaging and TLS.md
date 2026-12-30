# Deployment Packaging and TLS

## Verified stack · 30 December 2026

The [rehearsal](../../deploy/README.md) and [on-call instructions](../../deploy/RUNBOOK.md) are current. The web reporting build and Rust `a34b075` passed an isolated Linux Compose test on PostgreSQL 18.6 with schema 42 and Caddy 2.11.7. The earlier web `f911e21` and Rust `384a12d` pair passed at schema 41. The web image used Node 24.18.0 and React 19.3.1 under UID 1000. The Rust image ran as UID 10001. An online Cargo build stalled at registry fetch. The successful run copied only lockfile-matched crate archives and the public index into a disposable, network-disabled build stage with Rust 1.99.1. The release command and final runtime stage were unchanged.

The startup probes wait for readiness, which can briefly return 502 while the upstream starts or restarts. The test verified the HTTPS origin, catalog, compressed stylesheet contents, private HTML with and without a session, captured verification mail, Secure and HttpOnly session behavior, twelve fresh worker jobs and another set after restart. The pre-restart session survived. Invalid CSRF could not log out the account. After valid logout the saved session failed authentication. The test removed its disposable stack and volumes.

The network-disabled cache was a local build workaround. Normal CI must still prove remote package retrieval. Public TLS, object storage access, external provider delivery, on-call notification and release rollback require a target deployment.

## Earlier rehearsal notes

The web repository has `frontend/Dockerfile`, `deploy/compose.rehearsal.yaml`, `deploy/Caddyfile.rehearsal` and `deploy/README.md`. The separate Rust repository has its own Dockerfile and builds one image for the API, worker, and explicit migration command. Base image digests and dependency lockfiles are pinned. The app images run as non-root users. Both CI definitions include image startup smoke commands. The rehearsal publishes only a loopback TLS listener and uses private application and data networks.

React Router's Express adapter requires the external HTTPS scheme to reconstruct action URLs. In HTTPS mode, the web service sets forwarded host and scheme from `WEB_PUBLIC_ORIGIN`. The backend uses the same expected origin. Deploy this web listener privately behind the TLS edge. A regression test verifies same-origin action handling even when inbound forwarding values conflict.

Native verification used Caddy 2.11.7 with the exact rehearsal Caddyfile, a clean runtime directory with a production-only Node install, optimized `api`, `worker` and `db` binaries, and a new PostgreSQL database. It trusted only the generated local CA for the test. The HTTPS catalog, schema 18 readiness, registration, email verification through development capture, two Secure login cookies, signed-in account and six fresh worker records passed. A separate synthetic upstream proved that the Caddy-to-Node chain forwarded SSE chunks before the stream closed. All 24 frontend checks passed. The Compose configuration and CI YAML parse and the rehearsal publishes only the edge port.

The pinned images and Compose rehearsal passed locally on Linux with schema 40. The migration, API, worker, web and Caddy containers started, and the smoke script verified trusted HTTPS, registration, captured verification, Secure cookies, twelve fresh worker jobs, restart recovery, CSRF rejection and logout revocation. Backend runtime commands and writable media passed as UID 10001, and the web image runs as UID 1000. Remote CI remains unverified. Hosted staging still needs real certificates, storage, provider credentials, and outbound reconciliation. See [[30 - Mail Delivery and Recovery]] and [[22 - Phase 7 Finance Report]].

After building both images, pass the schema version declared by the backend checkout to the smoke script. The current schema uses `bash deploy/smoke-rehearsal.sh 42`. It verifies trusted HTTPS, API readiness, catalog rendering, and fresh worker results. The local Docker execution passed, including teardown.

The Compose smoke script now includes registration, captured email verification, login cookie attributes, and an authenticated API request. The local harness passed and rejected a session cookie missing Secure while still tearing down the test project.

The Compose rehearsal now assigns shutdown budgets to API, worker and web based on their stream and job lifetimes. Its smoke script restarts all three and verifies the pre-restart session afterward. The local Compose run restarted all three services and verified the saved session.

Worker recovery now requires successful ticks after a database checkpoint taken before service restart. The current container run observed all twelve successful jobs after the restart checkpoint.

The rehearsal now submits logout with the session CSRF token after service recovery and requires the retained cookie to fail authentication. The local Compose run verified that the retained cookie no longer authenticates.

The TLS smoke script checks invalid-CSRF logout rejection before the valid logout. A rejected request must leave the saved session usable. The local Compose run verified rejection and subsequent valid logout.

The smoke script rejects readiness from an older schema and restricts temporary files to the owner. PostgreSQL probes stop on errors and ignore local psql startup configuration. Shell syntax, current/old/missing schema cases, and temporary file permissions were checked locally. The container run verified schema 40 readiness.
