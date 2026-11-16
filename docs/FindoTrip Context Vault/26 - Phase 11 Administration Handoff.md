---
project: FindoTrip
phase: 11
date: 2026-11-16
tags: [findotrip, administration, rewrite]
---

# Phase 11 Administration Handoff

Account management, listing moderation, and the booking queue and calendar are verified locally. The Rust administration contract is available in the backend repository at `docs/administration-contract.md`.

## Accounts and provider approvals

- Open `/admin/accounts` as an administrator. Search by display name or email and filter by account status, role, and email verification. The list uses a 50-record cursor.
- Open an account to see status, verification, provider enrollment capabilities, and recent account-management events with actor IDs. Existing provider review screens handle enrollment decisions.
- Suspend or reinstate an eligible account, record manual verification, or grant or remove administrator access. Each change requires a reason. Role changes also require the acting administrator's password. Changes to access revoke the target's existing browser and native sessions.
- The backend checks active administrator access independently of the UI. It rejects self-changes, direct suspension of an active administrator, and reactivation of deactivated accounts. Existing CSRF protection applies to cookie mutations.

## Booking queue

- Open `/admin/bookings` to filter stays, vehicles, and tours by effective status and overlapping service dates. Dates on the web use Pakistan time. The API accepts explicit RFC 3339 instants. The end date is exclusive.
- Booking links reuse the existing booking detail and staff actions. Open `/admin/bookings/calendar` for seven consecutive days starting at a chosen Pakistan date. A booking appears on every day it overlaps. The view uses the queue's 50-result pages.
- Both screens use the shared versioned API and generated types. Native clients can use the same routes with an access token.

## Listing administration

- Open `/listing-review` and filter by search text, service type, status, or featured state. The cards display existing property, room, vehicle and tour details and decision history.
- Staff can publish an approved revision, feature or unfeature a published listing, send a listing back for changes, or archive it. Staff actions require a reason and enforce the listing revision. Unpublication clears featuring and requires review before republication. Archived listings retain historical room and booking references.
- Open `/catalog?featured=true` to see featured listings that satisfy the normal publication rules. Existing records default to unfeatured under schema 12.
- On a property card, **Archive a room type** removes an eligible room from active inventory and returns the listing to review. An audit entry records the room ID and reason. The archive is blocked for the final active room or a room with allocations. Listings can still be archived as a whole.
- Archived room rows and configured pricing rules are retained. Inventory editing returns active room resources only. The action bumps both revisions to reject stale listing forms, inventory edits, and quotes.

## Verification

47 Rust checks and 20 frontend checks passed. The isolated PostgreSQL tests covered denied access, administrator role changes, suspension, and revoked sessions. The development and production web journeys both exercised account filters, manual verification, suspension, reinstatement, audit history, and the booking queue. The local API reported schema 11 ready. Signed-out requests to the API and both web routes returned 401. Generated contracts matched the Rust export.

Backend commit `3666282fe0a5b290c23844e05f05af0619a20e13`. Frontend changes and this handoff are committed together. See `Inventories/phase-11-admin-checks.json` for the verification record.

The listing and calendar update passed 67 local checks, including fresh PostgreSQL schemas and both web journeys. The local upgrade reached schema 12. Acceptance exercised denied listing mutations, moderation and public featuring, preservation of existing bookings after archival, and a filtered calendar visible only to staff. Backend commit `0ad718464715b15d4ca416854fdcedd9ce4ac6d5`. See `Inventories/phase-11-listing-calendar-checks.json`.

The room administration update kept schema 12 and passed all 67 local checks. PostgreSQL tests covered denied access, allocation protection, the final active room guard, and inventory revision invalidation. Both web journeys verified that staff could archive an eligible room and see the recorded reason. Backend commit `cd53557f7b9eca60069ac2c46b7c18c69e1f6733`. See `Inventories/phase-11-room-checks.json`.

## Resume

P11-02 and P11-03 are complete locally. Start P11-04 with a typed, audited setting that pauses new booking holds. In `booking::hold`, check it after the idempotent replay branch and before the quote and capacity writes. Keep existing holds, cancellation, webhook processing, and the expiry worker available during the pause. Verify denied staff access, stale setting revisions, pause and resume, and successful replay of an already-created hold. Keep gateway credentials in runtime configuration. Then continue into reporting. P10-05 through P10-09 remain open in [[25 - Phase 10 Support Handoff]]. A real Stripe sandbox capture and refund remain open in [[22 - Phase 7 Finance Report]].
