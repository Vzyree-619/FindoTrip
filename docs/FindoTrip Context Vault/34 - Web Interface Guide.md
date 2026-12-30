# FindoTrip web interface

Updated 30 December 2026 · Web branch `revamp` · [Route registry](../../frontend/app/routes.ts) · [[32 - Web Workflow Guide]] · [[35 - Web Verification]]

This is the screen and component reference for the replacement web app. The images show the production renderer connected to a local API. Names, bookings, balances and messages are fixtures. Public catalog photographs came from this repository. The screenshots document product states. Never treat their numbers as operating results.

## Start with a decision

| Person | First page | Question it should answer | Usual next step |
| --- | --- | --- | --- |
| Visitor | [Explore](#public-discovery) | What can I book in this place at these dates? | Open a published listing, check inventory and get a dated quote. |
| Traveler | [Workspace](#traveler-workspace) | What do I need for my next trip? | Open the confirmed booking, voucher, directions in the listing or a support ticket. |
| Provider | [My listings](#provider-workspace) | Who needs a reply and which service can I change? | Handle a booking request, adjust inventory or submit a revision. |
| Administrator | [Marketplace overview](#marketplace-overview) | What needs attention now and what happened in this period? | Follow a count into its working queue or open the dated report. |

## Marketplace overview

![Marketplace overview showing three booking stages, five queues, recent bookings and service mix](Evidence/Web-2026-12-30/admin-overview.png)

[Phone layout](Evidence/Web-2026-12-30/admin-phone.png) · [Dark theme](Evidence/Web-2026-12-30/admin-dark.png) · [Overview route](../../frontend/app/routes/admin-overview.tsx) · [Layout and chart](../../frontend/app/styles/overview.css)

1. **Read the update time in PKT.** Choose 7, 28 or 90 days at `/admin/overview?days=28`. The default is seven calendar days including today. The right edge is a partial day. The API takes a consistent snapshot, so all panels share a cutoff.
2. **Read stages by hold date.** The solid green series counts holds created that day. The dashed orange line counts the same holds that reached submission. Dotted blue counts those that reached confirmation by the snapshot. A later cancellation leaves the earlier confirmation in that cohort. Never add the three totals. Every day, including a zero day, appears in **Daily figures**. Point at the plot for one date or use the table to compare dates without a pointer.
3. **Follow work that needs a decision.** The five queues count outstanding records across all dates. Changing the period leaves these counts alone. Provider applications opens submitted enrollments, Listing submissions opens submitted listings, Open tickets applies the open-state filter, Reported reviews counts unresolved review cases and New inquiries applies the new-status filter. Check system operations opens independent health evidence. A queue can change between loading this snapshot and opening its link.
4. **Inspect examples and composition.** Recent bookings links to the latest five holds in the period. The full booking queue has its own filters. Holds by service divides that period's holds into stays, vehicles and tours. Exact totals stay visible alongside the bars. Sparse data must never result in fabricated trend arrows or percentage growth.

On a wide screen the activity graph and recent bookings occupy the wider column. The narrower column holds the action queue and mix. At 961–1030 px the rail leaves too little chart space, so the panels stack. The rail collapses at 960 px, making room for two columns again above 790 px. Below that, activity, queue, recent activity and mix follow reading order. At 540 px the period control uses the full row. The trend graph is local SVG. Its labels thin out at small widths while the table keeps full dates and numbers.

A signed-out visitor can sign in. A traveler denied access can return to their workspace. A repeated or unsupported period offers the default seven-day view. A failed API call offers retry for the chosen period. No error state renders a chart of zeros.

## Administration and support

The administration rail groups **Marketplace**, **Support** and **Platform**. It scrolls independently and reveals the active route. The footer keeps System status reachable even on short screens. A direct URL always goes through the Rust permission check.

| Screen and URL | Inspect and act | Check before leaving |
| --- | --- | --- |
| [Provider approvals](Evidence/Web-2026-12-30/enrollment.png) · `/admin` | Read the selected capability and business details. Switch application state, inspect history and submit the decision with its reason. | Keep the selected state while paging. A decided row can leave the submitted queue. Reload a stale decision. |
| Listing review · `/listing-review` | Filter by service and publication or review state. Inspect the revision, room details and previous decisions. | Approval, publication, featuring and archival are distinct operations. Check what is public after a revision. |
| Accounts · `/admin/accounts`, `/admin/accounts/:id` | Search by name, email, role, verification and status. Inspect capabilities, restrictions, appeals and recent history. | Use the recorded reason for verification, access changes, suspension or reinstatement. Verify the audit record. |
| [Booking queue](Evidence/Web-2026-12-30/booking-queue.png) · `/admin/bookings`, `/admin/bookings/calendar` | Filter bookings by service, overlapping dates and status. Use the week view for timing conflicts. Follow the reference for permitted actions. | A booking's service dates and its hold creation date answer different questions. Preserve the staff navigation context. |
| Promotions · `/admin/promotions` | Inspect code constraints, validity, discount and redemption limits. Enter the reason required for a change. | Check the resulting state. A validation error returns focus to its explanation. |
| [Reports](Evidence/Web-2026-12-30/reports.png) · `/admin/reports`, `/admin/reports/export` | Apply start, exclusive end and an elapsed-hour support target. Read the as-of time before downloading CSV. | Use a maximum of 93 PKT days. Check the preview period and export parameters together. See the definitions below. |
| [Finance](Evidence/Web-2026-12-30/platform-finance.png) · `/finance` | Compare platform ledger balances and open the payout or dispute queue. | Check scope, currency, signed amounts and the affected provider before recording an adjustment. |
| [Tickets](Evidence/Web-2026-12-30/tickets.png) · `/staff/tickets`, `/staff/tickets/:id` | Filter by state, priority, category and assignment. Open the case, review the booking context and reply or add an internal note. | Distinguish customer-visible replies from staff notes. Paging keeps filters. |
| Visitor inbox · `/staff/support`, `/staff/support/:id` | Open an isolated visitor conversation and reply. | Use the guest thread's context. It cannot establish booking ownership. |
| Inquiries · `/admin/inquiries` | Filter by type and state, inspect the submission, close or reopen it. | Check the corresponding audit event. An alert email cannot serve as the source of truth for triage. |
| [Guest reviews](Evidence/Web-2026-12-30/review-moderation.png) · `/admin/reviews` | Switch between pending reports and hidden reviews. Read the reported review alongside the private reports. Dismiss reports, hide or restore with a moderation reason. | Recheck public visibility and the moderation history. Reporters and their reasons stay private. |
| Chat moderation · `/admin/chat-reports` | Inspect a reported message and the available evidence in the restricted queue. | Apply the permitted moderation action with context. Keep private conversation contents out of support exports. |
| Broadcasts · `/staff/broadcasts` | Choose an audience, content and delivery time. Follow the scheduled record. | Recipient preferences apply at delivery. A scheduled announcement has yet to reach recipients. |
| Support automation · `/admin/support-automation` | Inspect the active and scheduled support policy. Set the business hours, response target and effective time. | Previous periods retain their policy version. Check the effective instant before comparing outcomes. |
| [Operations](Evidence/Web-2026-12-30/operations.png) · `/admin/operations` | Check worker job age and outcome. Inspect pending, scheduled and retrying work and delivery times. | Look for an old tick or growing overdue queue. Follow [[30 - Mail Delivery and Recovery]] for mail. |
| [Audit history](Evidence/Web-2026-12-30/audit-history.png) · `/admin/audit`, `/admin/audit/export` | Follow the actor or subject of a change. Filter by category, action and dates. | Review up to 50 records before exporting the current page. Keep downloads private. |
| Request diagnostics · `/admin/requests` | Enter an API request ID to look up recorded validation or server failures across replicas. | Records expire after 24 hours. A missing record cannot prove that a request succeeded. |
| Job postings · `/admin/careers` | Maintain a position, deadline and external application destination. Publish or archive. | Verify the public link and expiry. There is no on-site application counter. |
| [Settings](Evidence/Web-2026-12-30/settings.png) · `/admin/settings` | Inspect hold duration, registration, submission, active sessions, templates and alert settings. Read integration configuration indicators. | Include a reason. On a revision conflict reload, review the new values and apply the intended change again. Configured credentials alone do not prove delivery. |

## Audit history

![A desktop audit timeline and its filter panel](Evidence/Web-2026-12-30/audit-history.png)

A traveler says an inquiry was closed twice. Open its audit link from Inquiries. Keep the subject selected, choose **Inquiries**, then look for **Inquiry closed** and **Inquiry reopened**. The result of each action stays visible even after a later change. The name links to the current account. **Filter by actor** keeps the other filters and follows the account ID. Use `system` for automated activity. The feed covers selected changes across accounts, listings, settings, inquiries and moderation. Private notes and reasons stay in their restricted workflows.

- On [a phone](Evidence/Web-2026-12-30/audit-phone.png), open **Filter history** above the first event. Escape closes the panel and restores focus. The filter form stays visible when scripting is disabled.
- The start date begins at midnight in Pakistan. Choose the following day as the excluded end to review a single date. Select up to 93 days, or clear both dates. The action list follows the selected category.
- Review the active filters above the events. Remove one to widen the search. Older results keep the filters and move focus to the heading. Return to the latest page for new activity. If the page is empty, check the subject and dates. An invalid link offers a reset. Access and connection errors have separate recovery links.
- **Export this page as CSV** uses the saved filters, including the cursor. Newer IDs stay outside the file. If the selected contents changed, refresh and review again. The file contains event ID, category, action, actor ID, subject ID, timestamp with offset and any inquiry outcome. Names and free text are excluded. Use the page button for a reviewed copy. Older direct download URLs without a comparison value return a fresh page.

Both captures use synthetic accounts and events. See [[35 - Web Verification#Administrator audit history]] for the checks.

## Reading reports and finance

![Dated platform report with money totals, payment methods, booking conversion and provider response times](Evidence/Web-2026-12-30/reports.png)

**Reports use a period.** In `/admin/reports`, gross uses first confirmation. Collections include recognized offline receipts and processor collections by method. Refunds use the recorded completion date. Undated historical refunds are shown separately. Net collected is collections less refunds. The hold cohort, provider decisions and support replies use their own denominators. The cutoff matters for an open request. Compare business-hours SLA outcomes by policy version separately from elapsed reply hours. Capacity use, completed bookings and no-shows describe booked units. Individual attendance is unavailable.

**Statements use all history.** On [desktop](Evidence/Web-2026-12-30/platform-finance.png) and [phone](Evidence/Web-2026-12-30/finance-phone.png), look for the scope beside the timestamp. Platform totals cover all providers. `/finance?mine=true` scopes an approved provider to their own statement, including when that provider is also an administrator. Net payable, reserves and posted commission come from ledger movements. Direct offline payments bypass those balances. Exact minor-unit values cross the API as strings. Keep signs and two decimal places when formatting PKR. The section links show Ledger, Payouts and Disputes. All-time balances stay stable when browsing older rows.

Use `/bookings/:id/payment` for a single booking. A traveler can submit an offline reference where allowed. The provider verifies the receipt through the booking action. A gateway return alone cannot mark a charge paid. Read the server state again before taking another action. Call out pending or failed reconciliation. Live payment processing and merchant policy remain launch gates.

## Provider responses and listing performance

![Staff can compare response outcomes and follow up on unanswered requests](Evidence/Web-2026-12-30/provider-responses.png)

[Provider desktop](Evidence/Web-2026-12-30/listing-performance.png) · [Provider phone](Evidence/Web-2026-12-30/listing-performance-phone.png) · [Web route](../../frontend/app/routes/request-report.tsx) · [API definitions](https://github.com/Vzyree-619/findotrip-backend/blob/main/docs/administration-contract.md)

| User and entry | What the list contains | Follow-up |
| --- | --- | --- |
| Staff · Reports → View by provider · `/admin/reports/providers` | One row per provider with submissions in the period. The link from platform reports carries the dates. | The name opens the account. **Platform reports** returns to the same dates. |
| Approved provider · Performance · `/manage/performance` | One row per listing with submissions to that provider. A provider with staff privileges sees their own listings here. | The title opens the editor. **Current requests** opens live provider bookings. |

1. Set **Start date**, **End date (exclusive)** and **Service**. **Run report** starts again on the first page. A new visit includes today and the preceding 29 days in Pakistan. The start is inclusive. The end date is the first day outside the period. Choose 1 to 93 days. The update time is the latest instant considered, even if the chosen end is in the future.
2. Read the six labeled counts alongside the colored strip. A submission belongs to one outcome. Its first confirmation, rejection, cancellation or expiry before the cutoff determines the outcome. A later cancellation leaves an earlier provider acceptance intact. **Other decision** includes a staff confirmation. **Awaiting decision** means no such event had been recorded by the cutoff.
3. **Response rate** counts provider acceptances plus declines as a share of all submissions. **Mean time to decision** averages the elapsed time for those provider responses. The overall value comes from individual requests. No decisions is different from a decision taking zero seconds.
4. Select **With requests waiting** to narrow the list. The totals stay visible for the full period and service. Run report keeps this choice. Open **Outcome details** to see the earliest waiting time and other dispositions. **Open oldest** takes you to the booking in your current workspace. Read the live booking before acting. An unanswered request in a historical window may have since been decided.
5. Up to 12 groups appear in stable ID order. The next and first-page links move focus to the results. The matching count includes later pages. Changing the filter starts on the first page. If work has moved since the last visit, the next page can be empty. Use **First page** to refresh.
6. **Export this page** uses the corresponding `/export` route. The CSV contains the displayed group IDs, names, period, service, filter, read time, counts and mean seconds, without traveler details or booking references. It runs a fresh query. Check the timestamp when reconciling. A blank mean means no sample. The export link is hidden when there are no rows.

Invalid dates or repeated filters offer **Reset filters**. Failed reads offer **Retry**. Signed-out visitors see **Sign in**. A signed-in user without the relevant role can return to their workspace. The web pages and downloads are private. The API authorizes each request independently.

## Traveler workspace

![Next trips with dates and vouchers, saved places and two review lists](Evidence/Web-2026-12-30/traveler.png)

[Phone in dark mode](Evidence/Web-2026-12-30/traveler-phone.png) · [Workspace route](../../frontend/app/routes/workspace.tsx) · [Trip cards](../../frontend/app/components/trip-plan.tsx) · [Review controls](../../frontend/app/components/traveler-reviews.tsx)

- **Plan the next trip.** `/workspace` starts with up to three confirmed bookings that have yet to end. Each card identifies the service, state, PKT start and end. Use View booking for a decision or Voucher for proof of confirmation. All bookings includes other states. With no upcoming trip, the discovery link is the useful next action.
- **Return to a place.** Saved favorites shows a thumbnail and listing name while the listing is published. An unavailable favorite remains removable without disclosing unpublished details.
- **Review the right visit.** Match the title and actual service end before expanding a completed trip. Score quality, communication and value from 1 through 5. Enter 10–3,000 characters and optionally attach up to five JPEG or PNG photos of up to 5 MiB each. Wait for uploads. Provider responses are public. The server decides whether Edit is offered for a visible review under 30 days old. Open Withdraw review and read the consequence before using Withdraw permanently. Withdrawal removes public visibility and cannot reopen that booking for a second review.
- **Move through history.** Favorites, reviewable trips and written reviews each request six records. Older and Newest links change one list and retain the others. The destination receives keyboard focus, including a second consecutive click on Older. End-of-list text offers a route back. Use Open workspace if a saved link is invalid.
- **Manage personal settings.** `/workspace#preferences` controls review prompts, chat notifications, public review naming and system, light or dark appearance. `/workspace#privacy` requires the current password for an export or deletion request. `/workspace/export` is a private POST download. A submitted deletion request awaits retention review. Account deactivation is a separate command.

| Journey | Page or file | Important state |
| --- | --- | --- |
| Quote and hold | `/quotes/:quoteId`, `/checkout/:quoteId` | Check the selected service, dates, quantity, total, terms and expiry. Provide the lead guest, driver or group leader as appropriate. A quote alone reserves no capacity. |
| Request and decision | `/bookings`, `/bookings/:id` | Filter history, open the snapshot, submit a hold before its expiry and inspect the provider's decision. Check cancellation entitlement before committing. Expired, rejected and canceled bookings retain history. |
| Travel documents | `/bookings/:id/voucher`, `/bookings/:id/calendar.ics` | Check the [voucher](Evidence/Web-2026-12-30/voucher.png) for a confirmed or completed booking. Print without the app navigation. Calendar export is a file snapshot. Changes require a fresh export. |
| Money | `/bookings/:id/payment` | Match the booking reference, payment method and refund status. Never enter card details in an offline reference, message or support ticket. |
| Conversations | `/chat`, `/chat/:id` | Choose an authorized thread, send a message, load history, inspect connection status or report a message. Reconnect before treating a quiet stream as current. |
| Support | `/tickets`, `/tickets/:id` | Choose the relevant category and booking, explain the issue and read the case history. Ticket attachments remain private. Staff notes stay outside the customer thread. |
| Updates | `/announcements` | Review announcements delivered to this account and manage the available preference. |
| Account | `/account` | Update details, verify email, manage password, MFA and devices or begin deactivation. Review current sessions after sensitive changes. Use the provider link here to enroll. |

## Provider workspace

![Provider dashboard with a booking request and filtered listing actions](Evidence/Web-2026-12-30/provider.png)

[Phone layout](Evidence/Web-2026-12-30/provider-phone.png) · [Property inventory](Evidence/Web-2026-12-30/room-inventory.png) · [Guest replies](Evidence/Web-2026-12-30/replies.png)

1. Start at `/providers`. Each capability has an independent application. Check required details, submit the draft and read the decision or requested changes. Use the approved capability to create the corresponding listing.
2. `/manage` brings pending booking requests forward. View all requests opens provider bookings. Search your listings by text and service. Each row shows revision and publication, then links to inventory, editing and review support. The listing index avoids fetching the upload library.
3. `/manage/new/:kind` supports `property`, `vehicle` and `tour`. `/manage/:id` edits an owned listing. Enter service-specific details, attach processed media, save the revision, submit for review, then publish when allowed. Check the public result. A failed upload should be fixed before submitting. New content can require another review.
4. At `/inventory/:id`, set the room units, vehicle availability or departure capacity and the associated prices. Check closed dates, minimum and maximum stays, buffers and guide overlap as relevant. A rejected version requires reading the latest configuration. Use public date search to check the result.
5. `/bookings?provider=true` shows provider work. Follow an item to review dates, accept or reject, verify offline evidence where offered and record completion or no-show as appropriate. `view=provider` and `view=admin` preserve the task's navigation on detail and payment links. The server derives permissions from the session and the booking.
6. `/manage/reviews` starts with Awaiting reply. Answered and All visible show reviews on this provider's services. Read the scores and the comment together. Avoid contact and booking details in public replies. The provider queue has no moderation evidence.
7. `/finance?mine=true` is the provider statement. Match a payable change to its booking or payout. A reservation moves funds out of available payable. Re-read balances after payout failure or an authorized adjustment. Messages and support use the same personal session as the traveler workspace.

8. [Performance](Evidence/Web-2026-12-30/listing-performance.png) shows submission outcomes by listing. Use [[34 - Web Interface Guide#Provider responses and listing performance]] to interpret the period and follow up on a request.

## Listing editor

![Property draft with editable details and live preview](Evidence/Web-2026-12-30/editor-property.png)

[Room types and rates](Evidence/Web-2026-12-30/editor-rooms.png) · [Vehicle credential](Evidence/Web-2026-12-30/editor-credential.png) · [Tour on a phone in dark mode](Evidence/Web-2026-12-30/editor-tour.png)

An approved provider opens **My listings** and selects **New property**, **New vehicle** or **New tour**. An existing row opens `/manage/:id`. Check the revision and publication state before editing. The four section links work with a keyboard. The preview sits beside the form on a large display and above it on a phone. Its illustration is a prompt to choose a cover. It never becomes a listing photo.

| Section | What to enter | What the guest will see |
| --- | --- | --- |
| 01 · Listing essentials | Title, city, country, description, base rate and optional amenities. Enter one amenity per line. Type PKR without grouping commas and use at most two decimal places. | The preview updates as you type. The displayed starting rate is only a guide. Dates and availability determine the quote. |
| 02–03 · Property | Enter the address, check-in and check-out times, house rules and cancellation policy. Add 1–30 room types. Each row has a bed configuration, guest limit, room count and nightly base rate. | Public details include the address and room choices. Use inventory to set nightly quantities. A room with active allocations cannot be removed or reduced below those bookings and holds. |
| 02–03 · Vehicle | Enter make, model, year, seats, transmission, fuel, deposit, driver, insurance and licence policies. Select day or hour. | The preview uses the chosen pricing unit. The private document is for verification. |
| 02–03 · Tour | Supply duration, group limit, departure type, meeting point, languages and requirements. Enter languages and itinerary steps on separate lines. Include what the price covers and excludes. | A shared departure uses a per-person rate. A private departure uses a per-group rate. Set the dates under **Inventory and pricing**. |
| 04 · Photos and credential | Use up to 12 JPEG or PNG photos. Choose **Use as cover** on a selected image. A vehicle needs a PDF under **Private credential**. Each upload can be up to 5 MB. | The cover leads the gallery. A public page never links the credential. The provider and authorized reviewers can download it privately. |

**Saving and submitting**

- A completed upload enters the file library. Check the selection before saving. Attached photos retain their saved order, with the chosen cover first. Previously attached files stay available after they leave the recent uploads list.
- **Save listing draft** keeps the listing private. A draft can have no photos. **Submit for review** needs at least one completed photo. A submitted listing is read-only. Read **Decision history** for staff feedback. After approval, choose **Publish listing** and check the public result.
- **Unpublish listing** hides an approved listing. Saving new details replaces the approval and requires a new review. Confirm that change before saving. **Archive listing** opens a separate confirmation. An archived listing cannot be edited or republished from the editor.

**Recovering edits**

With JavaScript enabled, **Go to field** focuses the invalid control. A rejected save keeps the current values. If another tab saved first, select **Open the saved version in a new tab**. Compare the drafts and copy the changes you want into the newest revision. The editor never overwrites a newer revision automatically.

While there are unsaved edits, status actions are disabled. **Keep editing** or Escape cancels an in-app exit. **Discard changes** leaves without saving. Closing or reloading the browser can lose edits. Only a successful save persists a draft. The live preview, upload controls, dynamic room rows and in-app recovery require JavaScript.

## Public discovery

![FindoTrip search, illustrated Karakoram landscape and recent tours, vehicles and stays](Evidence/Web-2026-12-30/home.png)

[Phone search](Evidence/Web-2026-12-30/home-phone.png) · [Tour detail](Evidence/Web-2026-12-30/public-tour.png) · [Availability](Evidence/Web-2026-12-30/availability.png) · [Sign-in](Evidence/Web-2026-12-30/sign-in.png)

| URL | Purpose and states |
| --- | --- |
| `/`, `/catalog` | Search by destination, service and keyword. More filters expands the secondary controls. Use the base rate as an indication until checking dates. Keep a route to clear filters when no service matches. Failed discovery needs a retry, never made-up listings. |
| `/listings/:id`, `/hosts/:id` | Inspect a published service, media, amenities, location and host inventory. Use the public listing to check a date, save it or read reviews. Unpublished or inaccessible resources must not leak draft information. |
| `/listings/:id/reviews` | Read visible guest reviews and replies. The public aggregate includes all visible scores even when the displayed list is shorter. A signed-in report goes to staff. |
| `/date-search`, `/availability/:id` | Enter a stay interval, rental times or tour window and quantity. A stay's checkout date is excluded. Review the calendar, try alternatives and request a quote. Signing in from availability can resume the local selection. |
| `/login`, `/register`, `/reset`, `/account-appeal` | Enter the account flow, complete a challenge when applicable, recover access or submit an appeal. Check the next-step message after submission. Password recovery uses a single-use token. |
| `/support`, `/contact`, `/partners`, `/feedback`, `/report` | Visitor support uses an isolated conversation. Contact accepts structured inquiries. The last three URLs select the matching category. A submitted issue goes to triage. The site cannot provide emergency response. |
| `/weather`, `/currency` | Read the source, observation time, stale state and fallback language. Destination search depends on configuration. Conversion is indicative. Charges retain their quoted currency. |
| `/about`, `/team`, `/press`, `/investors`, `/careers` | Read versioned information, contact the appropriate team or open a published job's external application. Expired jobs leave the public index. |
| `/help`, `/tips`, `/accessibility`, `/privacy`, `/cookies` | Find guidance and links to working controls. Redirect policy questions to the owner. Terms of Service still needs approved wording. |
| `/status` | Inspect service readiness without private diagnostic details. A failure must remain visibly distinct from a healthy response. |
| `/robots.txt`, `/sitemap.xml`, `/sitemap-pages.xml`, `/sitemap-listings.xml` | Machine-readable discovery for the intended origin. Only eligible public content belongs in sitemaps. Verify crawl rules alongside actual session permissions. |


## Visual system and interaction rules

Use [shared styles](../../frontend/app/styles.css), [dashboard styles](../../frontend/app/styles/dashboard.css), [the navigation map](../../frontend/app/lib/workspace-navigation.ts) and the feature styles in [app/styles](../../frontend/app/styles/). Add a route-level stylesheet where a feature has a layout of its own.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--ground` | `#fafbf8` | `#101c1b` | Page background |
| `--paper` | `#ffffff` | `#1b2826` | Form, panel and row surfaces |
| `--wash` | `#edf3ef` | `#253633` | Quiet grouping and secondary actions |
| `--ink` | `#142f2c` | `#edf5f1` | Headings and primary text |
| `--muted` | `#506461` | `#b8cdc7` | Supporting labels, dates and context |
| `--line`, `--edge` | `#dce5df`, `#81958d` | `#354d47`, `#829f97` | Dividers and the stronger input boundary |
| `--accent` | `#11604c` | `#98dfc1` | Navigation and linked actions |
| `--focus` | `#086853` | `#92ecd1` | 3 px focus outline with 3 px offset. The rail uses a warm, high contrast outline. |
| `--sun`, `--deep` | `#f58842`, `#105640` | Same | Illustration and primary action surfaces |

**Type and spacing.** The local variable DM Sans face uses optional display and a system fallback. Body text starts at 15 px with 1.55 leading. Standard headings use 28–40 px at weight 730, 21 px at 680 and 17 px at 650. Dashboard h1 scales from 27 to 36 px and h2 is 20 px. Align amounts, dates and counts within rows. Keep short section names and action verbs. State the unit and timezone at the first relevant value. Panels share a 16 px radius. The public container is at most 1,232 px with 16–56 px gutters. Dashboard content reaches 1,470 px with a narrower reading measure for forms.

**Illustration and symbols.** The [compass](../../frontend/app/components/brand.tsx), [Karakoram landscape](../../frontend/app/assets/karakoram.svg) and [valley crossing](../../frontend/app/assets/valley-crossing.svg) give discovery and sign-in their identity. Use actual service photography for catalog results. Keep illustrations away from operational tables. [SymbolIcon](../../frontend/app/components/symbol.tsx) owns the dashboard's 31 inline drawings in a 24-unit square with rounded 1.75-unit strokes. A house identifies a stay, a car a rental and a routed pin a tour. A ticket identifies a booking and a clipboard a decision. Reuse a symbol for the same meaning. Pair each with text or an accessible name on the containing control. Decorative paths stay out of the accessibility tree. The full set stays out of public discovery.

**Navigation.** The 242 px sticky rail and 74 px top bar yield to a compact 64 px header at 960 px. Use the workspace picker to move between approved roles. The account initials link to the signed-in profile and the broadcast mark opens announcements. On a phone, the menu uses a native disclosure with a constrained, scrollable list. Escape closes it and returns focus. Tab can leave it. A completed navigation closes the disclosure. Follow the current-page marker through nested screens. The first keyboard stop skips to the main landmark. Dashboard route changes move focus to main and anchored navigation targets the selected section. Back and Forward keep browser restoration.

**Responsive content.** Check long property names, repeated bookings, zero results, three-digit ticket counts, missing photos and signed amounts. Below 720 px, search controls, travel cards and actions wrap to available space. At narrow widths stack labels with values. Preserve columns where comparing dates or amounts needs them. Limit horizontal scrolling to the focused table region. At 320 px the document itself must fit. On print, remove the bar, rail and buttons. Check voucher dates and payment evidence on paper.

### States to document for every change

| Situation | Expected behavior |
| --- | --- |
| Initial request | Server HTML includes one meaningful title, h1 and `main#main`. The primary read task works before hydration where practical. Upload, live update and print controls need a browser. |
| Navigation or submission | Preserve the last stable page during a route load. The dashboard bar exposes a loading status. Give consequential submissions a pending state. Do not confirm success before receiving a server response. Respect reduced motion. |
| No records or no matches | State whether there are no records, no matches for these filters or no older results. Offer an appropriate first action, filter reset or newest page. Reserve zero for measured zero. |
| Invalid input or stale version | Label every field. Announce the error and focus the feedback where validation returns to the page. Preserve safe input when possible. Re-read current values on a revision conflict. Avoid echoing credentials. |
| Unauthenticated or denied | Offer sign-in or an authorized destination. Hide irrelevant controls and check permission at the API for every read, action and download. A role label in a URL grants no access. |
| Network failure or stale information | Keep failure distinct from no results. Offer retry where safe. Show when a cached observation was fetched. Recheck remote transaction state before retrying a financial action. |
| Destructive change | Show the affected record and consequence before the commit action. Use explicit text for withdrawal, suspension and deletion requests. Preserve a reason or audit record where the API requires one. |
| Success | Announce the result in text. Revalidate affected counts, filters, balances and public visibility. A completed task can leave the active list. |

### Implementation checklist

1. Register the path and place it under the right layout. Add its section and active-state behavior. Make both a cold direct visit and a client navigation.
2. Reuse the [disclosure](../../frontend/app/components/disclosure.tsx), [booking rows](../../frontend/app/components/booking-rows.tsx), [review presentation](../../frontend/app/components/review.tsx) or [page links](../../frontend/app/components/workspace-pager.tsx) where they represent the same behavior. Keep business decisions in Rust.
3. Check permission, loading, zero, populated, long, stale and error states. Try keyboard only, zoom, dark appearance, reduced motion, no JavaScript for read paths and narrow print when applicable.
4. Add the route to [screen acceptance](../../frontend/acceptance/screen-audit.mjs) or pass a real fixture URL from the authenticated journey. Check public titles, canonicals, crawl directives and transfer budgets. Use [[35 - Web Verification]] for commands.
5. Refresh these captures using synthetic accounts. Record the viewport, state, revision and any remaining gap. Never capture a live session token, recovery code, private message or real payout reference.
