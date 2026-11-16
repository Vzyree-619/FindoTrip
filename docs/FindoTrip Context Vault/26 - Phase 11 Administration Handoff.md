---
project: FindoTrip
phase: 11
date: 2026-11-16
tags: [findotrip, administration, rewrite]
---

# Phase 11 Administration Handoff

Account management is verified locally. The initial booking queue is live in the local preview. The Rust administration contract is available in the backend repository at `docs/administration-contract.md`.

## Accounts and provider approvals

- Open `/admin/accounts` as an administrator. Search by display name or email and filter by account status, role, and email verification. The list uses a 50-record cursor.
- Open an account to see status, verification, provider enrollment capabilities, and recent account-management events with actor IDs. Existing provider review screens handle enrollment decisions.
- Suspend or reinstate an eligible account, record manual verification, or grant or remove administrator access. Each change requires a reason. Role changes also require the acting administrator's password. Changes to access revoke the target's existing browser and native sessions.
- The backend checks active administrator access independently of the UI. It rejects self-changes, direct suspension of an active administrator, and reactivation of deactivated accounts. Existing CSRF protection applies to cookie mutations.

## Booking queue

- Open `/admin/bookings` to filter stays, vehicles, and tours by effective status and overlapping service dates. Dates on the web use Pakistan time. The API accepts explicit RFC 3339 instants. The end date is exclusive.
- Booking links reuse the existing booking detail and staff actions. The calendar grid remains open under P11-03.
- Both screens use the shared versioned API and generated types. Native clients can use the same routes with an access token. No database migration was necessary.

## Verification

47 Rust checks and 20 frontend checks passed. The isolated PostgreSQL tests covered denied access, administrator role changes, suspension, and revoked sessions. The development and production web journeys both exercised account filters, manual verification, suspension, reinstatement, audit history, and the booking queue. The local API reported schema 11 ready. Signed-out requests to the API and both web routes returned 401. Generated contracts matched the Rust export.

Backend commit `3666282fe0a5b290c23844e05f05af0619a20e13`. Frontend changes and this handoff are committed together. See `Inventories/phase-11-admin-checks.json` for the verification record.

## Resume

Start P11-02 by mapping what the existing listing review and publication workflows already cover before adding administrator controls. Finish the booking calendar under P11-03 and continue through typed settings and reporting. P10-05 through P10-09 remain open in [[25 - Phase 10 Support Handoff]]. A real Stripe sandbox capture and refund remain open in [[22 - Phase 7 Finance Report]].
