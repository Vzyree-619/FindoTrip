# Web Workflow Guide

Use this guide with the replacement frontend in `frontend/`. The local preview is `http://127.0.0.1:5174`. [[34 - Web Interface Guide]] shows each screen and its states. [[12 - Phase Ledger and Handoff]] tracks outstanding acceptance.

## Travelers

1. Open `/register`, create an account, and use the verification token from the email in `/account`. Local development captures messages in the Rust mailbox CLI. Provider email delivery needs configuration and inbox acceptance.
2. Sign in at `/login`. Use `/account` to change your profile or password and revoke devices. `/reset` requests a recovery token and accepts a new password. A successful password reset signs out existing devices.
3. Browse `/catalog` or use `/date-search` for date availability. Open a listing and request a quote. The quote and checkout pages show the selected service, dates and price supplied by Rust.
4. At checkout, enter traveler details and hold the availability. Submit the booking before its displayed expiry. New holds use the administrator's duration setting and can end at service start. Follow the booking detail page to track the provider's decision.
5. Open `/bookings` for history. Confirmed bookings expose their voucher and calendar export where eligible. Payment records and available payment actions appear on the booking payment page. Stripe requires configured test credentials and still has an open independent sandbox acceptance gate.
6. Use the booking actions for cancellation and read its resulting entitlement and payment state. Use `/tickets` for support on an active booking and `/chat` for existing conversations.
7. Open `/workspace` for your next three confirmed trips, saved listings and reviews. Match repeat visits by end date. Browse older trips and written reviews independently. Use Preferences to change appearance or review privacy. A privacy request starts an operational workflow. Use the current password in the Privacy section to request deletion or download your account data.

## Providers

1. Open `/providers` to save and submit an enrollment for your service capability. Follow the decision and requested changes there.
2. After approval, open `/manage` and choose a service. Use the numbered sections to enter the details and rates. Add listing photos, choose a cover and save a draft. A vehicle also needs a private PDF. Submit for review, then publish once approved. Saving an edit to a published listing takes it off the public site until approval and publication. See [[34 - Web Interface Guide#Listing editor]] for conflicts and recovery.
3. Open the listing's inventory screen to configure dates, capacity and prices. Check public availability after saving. The backend validates overlap and capacity rules across clients.
4. Start at the requests on `/manage` or open `/bookings?provider=true` to review and decide bookings. Use `/manage/reviews` to reply to guests on your own listings.
5. Use `/finance?mine=true` for your statement, payouts and disputes. Offline receipts go directly to you and are excluded from the platform ledger.

- `/manage/performance` shows your submitted requests by listing. Filter by dates and service, choose **With requests waiting** and use **Open oldest**. Confirm that the booking still needs a response. The export includes only the visible page.

## Staff

- Start at `/admin/overview`. Choose a 7, 28 or 90 day view, read the update time and follow a queue link. Daily figures gives the exact values behind the graph. Queue counts always span all dates.
- `/admin/reviews` holds pending reports and hidden reviews. `/admin/chat-reports` handles reported messages. Keep the evidence within moderation.
- `/finance` shows the platform statement for administrators. Check the provider, currency, period and payment method before comparing figures with Reports.
- `/admin` handles provider enrollment decisions. `/listing-review` handles listing review.
- `/admin/accounts` handles account verification, roles and suspension. Review audit history for recorded changes.
- `/admin/bookings` and `/admin/bookings/calendar` show the booking queue and weekly calendar. Booking actions use the shared domain rules.
- `/admin/settings` controls new holds and their duration. Include a reason and reload after a revision conflict.
- `/staff/tickets` and `/staff/support` handle tickets and visitor conversations. Ticket notes stay within the staff workflow. Filter tickets by status, priority and category; staff can also choose Assigned to me or Unassigned. Older tickets preserves the selected filters.
- `/admin/inquiries` filters submitted inquiries by status and category. Close or reopen a record there and use its audit link to inspect the actor and outcome. The public contact form also handles feedback, partnerships and site issues. Immediate danger requires local emergency services.
- `/staff/broadcasts` schedules announcements. `/announcements` lets recipients review their announcements and preferences.
- `/admin/careers` manages public job postings. `/admin/reports` shows dated aggregates and the CSV export. Choose **View by provider** to compare outcomes. The waiting filter narrows the provider rows while keeping the full-period totals. See [[34 - Web Interface Guide#Provider responses and listing performance]].

## Connection and delivery problems

Start at `/status` for API and database readiness. In Admin Operations, check whether the relevant worker is fresh and inspect due and scheduled queues. Mail retries overlap pending counts. Provider acceptance records submission for delivery. See [[30 - Mail Delivery and Recovery]] for provider and retry procedures.

Follow a selected change in [audit history](34%20-%20Web%20Interface%20Guide.md#audit-history). Select a subject or actor to narrow the feed. Use the following date as the excluded end of a day in Pakistan. Export the reviewed page only. If the selection changed, reload and check it again.

Use `/admin/requests` with a request ID when an API validation or server failure needs investigation. The lookup covers recorded validation and server failures across API replicas for up to 24 hours. The worker prunes expired records. `/admin/audit` provides durable account, listing, setting and inquiry change records.

For installation and recovery, follow [[29 - Phase 15 Clean Checkout]], [[28 - Phase 14 Recovery Rehearsal]], and [[31 - Deployment Packaging and TLS]]. See the [operator runbook](../../deploy/RUNBOOK.md) for incident handling. Hosted staging, native-device acceptance and real payment reconciliation remain open.
