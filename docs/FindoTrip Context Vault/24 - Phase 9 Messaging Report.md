# Phase 9 messaging and visitor support

Implemented 16 November 2026. Rust schema 8 adds booking conversations for the recorded customer and provider. The React Router frontend and shared native-ready client use the same membership rules and versioned endpoints.

## Booking conversations

Submitted bookings open a single private conversation. Messages support replies, author-only edits and deletion, per-member hiding, archiving, search and paginated history. Unread badges and peer receipts derive from the persisted read cursor. A send UUID deduplicates replay and rejects a changed payload. The database locks writes per conversation and commits message changes alongside event IDs.

An authenticated SSE connection carries invalidations and heartbeats. Reconnect reads durable state. The process caps active streams and the connection closes on disconnect, expired identity or the stream lifetime limit. Two local Rust processes sharing PostgreSQL exchanged invalidations in the acceptance test. Typing and online presence use six- and twenty-second TTLs. Multiple tabs sharing a session preserve active typing until it expires.

The responsive web screen is linked from the booking. It displays unread counts, photo previews and an opt-in browser alert control. Photos use the existing private, normalized upload pipeline. The device can retry up to 20 queued messages per account and conversation when the thread is open. Retries reuse the original UUID and persist a completed attachment reference. A photo whose upload was interrupted must be reattached.

## Visitor support

The floating Support link opens a separate 24-hour visitor session. It does not take an email or derive an account from one. A scoped HttpOnly cookie authorizes each isolated visitor thread. Exact origin and shared creation and per-thread rate limits protect the API. The staff inbox requires administrator authorization. Staff can reply without becoming members of private booking conversations. Phase 10 will add tracked support tickets and richer operations.

## Verification

64 local checks and journeys passed, including 44 backend checks and 20 frontend/shared checks. Tests cover membership isolation, idempotent concurrent sends, read cursors, edits/deletion, private photo access, presence expiry, visitor isolation, SSE stream limits and slot recovery after disconnect. In both frontend modes the acceptance suite used distinct customer/provider sessions, a separate Rust replica and a shared database. The offline queue test checks original-ID retention across a failed send and a later retry. See `Inventories/phase-9-checks.json`.

Browser notification delivery outside an open conversation, production rate tuning, and native-device verification remain outside these local checks. Phase 7 still needs a real Stripe sandbox checkout and refund. See the Rust repository's `docs/chat-contract.md` for endpoint details.
