# Phase 14 Recovery Rehearsal

> The recovery exercise was repeated on schema 41 on 30 December 2026. Use [the current recovery instructions](https://github.com/Vzyree-619/findotrip-backend/blob/main/docs/database-recovery.md) and the [release runbook](../../deploy/RUNBOOK.md). The earlier exercise below is historical.

Start at [[00 - Context Wall]].

The Rust repository contains `docs/database-recovery.md` and `scripts/rehearse-db-restore.py`. Build the API, worker, and database binaries, put the PostgreSQL client tools on PATH or set `PG_BIN`, and run the script with `TEST_DATABASE_ADMIN_URL` set to a local maintenance database URL. The account needs permission to create disposable databases.

The rehearsal migrated a fresh source database to schema 16, inserted synthetic account, audit, careers and inquiry records, and created a custom-format backup. A duplicate table deliberately caused the first restore to fail. PostgreSQL rolled back the restore transaction. A clean retry restored the records and audit sequence, passed the Rust database check and a repeat migration, and served the restored careers entry through a fresh loopback API with a healthy readiness endpoint. The script stopped the test API and removed the disposable databases. The worker rehearsal starts the Rust worker on the restored database, stops it, inserts a due broadcast for an opted-in fixture account, then restarts it. It checks the persisted delivery and a successful worker tick. A further restart must leave both delivery timestamps intact.

P14-03 and P14-05 remain open for the chosen staging environment, including migration and rollout procedures, media recovery, worker recovery, and gateway reconciliation. [[22 - Phase 7 Finance Report]] tracks independent Stripe sandbox acceptance.

The schema 17 preview upgrade ran locally with a pre-migration archive in the backend's ignored `.local-data/` directory. Readiness succeeded directly and through the frontend, the public catalog loaded, and booking, broadcast, chat presence, finance and review invitation jobs recorded fresh ticks.
