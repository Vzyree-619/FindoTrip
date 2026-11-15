# Phase 7 finance and verification

Updated 15 November 2026. The Rust API, worker, shared API client, and React Router screens implement the local finance workflow on schema 6. The real Stripe sandbox acceptance step remains open pending a PKR-capable test account and matching webhook credentials. JazzCash is disabled pending merchant documentation and test credentials.

## Payment flow

After the provider confirms the booking, its customer can open the payment page. It uses the existing immutable booking total and currency. A configured Stripe sandbox account creates a hosted Checkout Session for PKR automatic capture. The browser returns to a read-only payment page. Capture requires a signed Stripe event or verified Stripe API status read by the Rust worker. The gateway URL must use Stripe's exact HTTPS Checkout host. Card fields stay on the hosted page.

Stripe receipts bind to the exact raw request body and a timestamp within five minutes. PostgreSQL stores unique normalized receipts, and workers reconcile amount, currency, booking, method and gateway object. Duplicate event IDs or captures do not change the balance twice. Failure or expiration evidence can update an unsettled attempt, but an older event cannot undo a captured payment. Known Checkout Sessions are polled to recover missed webhooks. Stable provider keys protect retries after request timeouts. Booking holds and provisional requests cannot start card checkout.

Offline funds go directly to providers. The customer can submit a reference and an authorized provider can confirm it. An administrator can separately record evidence of an offline refund without affecting platform cash or provider payable. Existing offline confirmations migrate as receipts.

## Refunds and settlement

A cancellation queues its eligible Stripe refund. A charge first verified after the booking leaves confirmation queues a full refund without restoring the booking. Admin requests support partial refunds. Queued and pending amounts reserve capacity against the charge, and a refund worker uses the same idempotency key for retries. Response identity, amount, currency, and intent are verified before a successful refund is posted. Uncertain requests after the automatic retry window stay in review. Administrator evidence can confirm offline refunds and payouts.

The sandbox policy snapshots 10% commission. Retained gross is the charge less confirmed refunds. Commission is rounded half up and provider net is retained gross less commission. A terminal booking settles when refunds and pre-settlement disputes are resolved. The immutable PKR journal gives each transaction equal debit and credit. Available and reserved provider balances derive from the journal. Requests reserve availability; administrator approval and a unique external settlement reference advance a payout. Failure releases the reservation. The app records payout evidence and does not send a bank transfer.

These are sandbox accounting definitions. Commercial collection ownership, merchant and currency eligibility, processor fees, exchange and bank settlement need separate business approval before production use.

## Interfaces and evidence

- Customer payment and refund page at `/bookings/:id/payment`.
- Provider/admin ledger, balances, payout, adjustment and dispute controls at `/finance`.
- Shared generated API methods for payment reads, Stripe checkout, offline evidence, refund requests and finance actions.
- PostgreSQL signed protocol fixtures verify forged signatures, duplicate and wrong-value events, out-of-order failure, browser-return query tampering, late captures, partial refund limits and concurrent payout reservation.
- Real local Rust/PostgreSQL journeys in both frontend modes exercise checkout through booking acceptance, offline receipt submission, confirmation, partial offline refund evidence, and provider finance reads.

See `Inventories/phase-7-checks.json` for local runs. The backend finance contract contains sandbox setup and verification steps. Keep Phase 7 open until a real test charge and refund reconcile against the Stripe sandbox. Production and mobile-device acceptance remain separate.

Provider references: [Stripe Checkout Session API](https://docs.stripe.com/api/checkout/sessions/create), [Stripe webhook verification](https://docs.stripe.com/webhooks/signature), [Stripe currency policies](https://docs.stripe.com/currencies), [Stripe account availability](https://stripe.com/global).

62 local tests and journeys passed, including 43 backend checks and 19 frontend/shared checks. Schema 6 readiness, the worker, matching OpenAPI and generated types were verified.
