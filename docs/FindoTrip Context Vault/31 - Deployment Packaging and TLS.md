# Deployment Packaging and TLS

The web repository has `frontend/Dockerfile`, `deploy/compose.rehearsal.yaml`, `deploy/Caddyfile.rehearsal` and `deploy/README.md`. The separate Rust repository has its own Dockerfile and builds one image for the API, worker, and explicit migration command. Base image digests and dependency lockfiles are pinned. The app images run as non-root users. Both CI definitions include image startup smoke commands. The rehearsal publishes only a loopback TLS listener and uses private application and data networks.

React Router's Express adapter requires the external HTTPS scheme to reconstruct action URLs. In HTTPS mode, the web service sets forwarded host and scheme from `WEB_PUBLIC_ORIGIN`. The backend uses the same expected origin. Deploy this web listener privately behind the TLS edge. A regression test verifies same-origin action handling even when inbound forwarding values conflict.

Native verification used Caddy 2.11.7 with the exact rehearsal Caddyfile, a clean runtime directory with a production-only Node install, optimized `api`, `worker` and `db` binaries, and a new PostgreSQL database. It trusted only the generated local CA for the test. The HTTPS catalog, schema 18 readiness, registration, email verification through development capture, two Secure login cookies, signed-in account and six fresh worker records passed. A separate synthetic upstream proved that the Caddy-to-Node chain forwarded SSE chunks before the stream closed. All 24 frontend checks passed. The Compose configuration and CI YAML parse and the rehearsal publishes only the edge port.

Docker engine execution and CI are pending. The native run validates application startup and proxy behavior, while the actual image and Compose runtime need a Docker host. Hosted staging still needs real certificates, storage, provider credentials, and outbound reconciliation. See [[30 - Mail Delivery and Recovery]] and [[22 - Phase 7 Finance Report]].

After building both images, pass the schema version declared by the backend checkout to the smoke script. The current schema uses `bash deploy/smoke-rehearsal.sh 40`. It verifies trusted HTTPS, API readiness, catalog rendering, and fresh worker results. Shell syntax and simulated success and failure paths passed locally, including teardown and failure logs. Docker execution remains pending.

The Compose smoke script now includes registration, captured email verification, login cookie attributes, and an authenticated API request. The local harness passed and rejected a session cookie missing Secure while still tearing down the test project.

The Compose rehearsal now assigns shutdown budgets to API, worker and web based on their stream and job lifetimes. Its smoke script restarts all three and verifies the pre-restart session afterward. Shell syntax, parsed shutdown values, and a simulated restart/cleanup path passed. Docker execution remains pending.

Worker recovery now requires successful ticks after a database checkpoint taken before service restart. The local harness passed with six new observations and failed with five, with teardown on both paths. The actual container run remains pending.

The rehearsal now submits logout with the session CSRF token after service recovery and requires the retained cookie to fail authentication. Shell syntax and simulated successful revocation and failed revocation paths passed. Actual Compose execution remains open.

The TLS smoke script checks invalid-CSRF logout rejection before the valid logout. A rejected request must leave the saved session usable. The simulated success and unexpected-redirect failure paths passed. The actual container run remains pending.

The smoke script rejects readiness from an older schema and restricts temporary files to the owner. PostgreSQL probes stop on errors and ignore local psql startup configuration. Shell syntax, current/old/missing schema cases, and temporary file permissions were checked locally. Container execution remains pending.
