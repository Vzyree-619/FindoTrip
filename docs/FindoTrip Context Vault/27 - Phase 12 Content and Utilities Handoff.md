# Phase 12 Content and Utilities Handoff

## Booking calendar export

- Open an authorized confirmed or completed booking and select **Download calendar event**. The route is `/bookings/:id/calendar.ics`.
- The web resource reads the real booking using the existing Rust authorization check. It returns an attachment with a stable event ID and the stored service start and end converted to UTC. Only the booking title and schedule are included.
- The generated event uses iCalendar text escaping, CRLF line endings, and UTF-8 line folding. See [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545).
- Downloaded files are snapshots. A later cancellation blocks a fresh download. Google and Outlook synchronization is deferred. Synchronization would require OAuth-scoped adapters and a conflict policy covering booking changes and cancellations.

## Public information pages

- `/about` explains the marketplace and links to date search and provider applications.
- `/help` links to booking management, password reset, support tickets, and visitor support.
- `/accessibility` explains the skip link and links to appearance preferences and barrier reporting.
- `/tips` describes how to compare stays, rentals, and tours, check booking terms, and use vouchers, calendars, and support. It is linked from the footer and public sitemap.
- `/privacy` explains account data exports, deletion requests, session management, and contact options. It links to the existing controls from the footer and sitemap. Formal policy text remains open.
- `/press` provides a product description, the existing downloadable PNG logo, and a link to media inquiry intake. It appears in the footer and sitemap.
- `/team` points visitors to support, partnership inquiries, and open roles.
- `/investors` points investor and due diligence inquiries to the contact queue.
- `/cookies` explains the session cookie and locally queued chat drafts, with links to account and privacy controls.
- The pages use versioned copy, page-specific metadata, and footer navigation. Remaining legal and editorial pages are tracked under P12-03.

## Public discovery

- `/sitemap.xml` indexes `/sitemap-pages.xml` and pages of `/sitemap-listings.xml`. The fixed pages include home, date search, About, Help, Accessibility, and Travel Tips. Absolute URLs come from `WEB_PUBLIC_ORIGIN`.
- `/robots.txt` advertises the sitemap and excludes account, booking, and operations paths from crawler access. Existing access checks continue to govern requests.
- Listing sitemaps use the published public catalog with up to 50 entries per page. Each request reflects current publication state subject to the five-minute cache. Catalog errors return 503. Invalid or empty listing pages return 404. Protocol references are [Sitemaps](https://www.sitemaps.org/protocol.html) and [Robots Exclusion Protocol](https://www.rfc-editor.org/rfc/rfc9309).

## Careers

- The public `/careers` page lists published postings through their closing date in Pakistan time. Careers is linked from the footer and the sitemap.
- `/admin/careers` supports drafts, revisions, publication, and archival. Rust checks administrator access, validates application URLs, and audits changes. Independent edits use revision checks.
- Applicants follow an external HTTPS link. FindoTrip records job postings and makes no claim about application totals.
- Schema 15 adds the careers table. See `docs/careers-contract.md` in the Rust repository.

## Inquiries

- `/contact` accepts general questions, feedback, partnership requests, and site issues. A receipt means the inquiry was saved for staff review.
- Legacy URLs `/partners`, `/feedback`, and `/report` redirect to the matching contact category. About links to partnership inquiries, and Help links to feedback and site reporting. Reports go to the inquiry queue for review.
- `/admin/inquiries` lists new and closed inquiries. Administrators can close or reopen records. The backend records status changes and actors.
- The backend uses per-address and global limits. Identical submissions with the same ID share a receipt. The public receipt excludes the email and message.
- Schema 16 adds inquiries. The staff queue is the delivery destination for this slice. External email remains open.

## Travel weather

- `/weather` supports Islamabad, Lahore, Karachi, Skardu, Gilgit, and Murree. The Travel Tips page and sitemap link to it.
- The web server uses the legacy wttr.in provider. It displays current conditions, up to three daily temperature ranges, the provider's nearby location when different, and retrieval time in Pakistan time.
- Each server process caches fresh readings for ten minutes, coalesces simultaneous lookups, and backs off for one minute after a failure. Successful previous readings can be shown with a fallback label for up to one hour. The server returns a clear unavailable state when it has no eligible reading.
- The request uses a fixed HTTPS host, a four-second timeout, and a 256 KiB response limit. Free-text search for locations in Pakistan is available when an authorized Nominatim-compatible geocoder is configured. See [wttr.in](https://github.com/chubin/wttr.in).

Set `GEOCODER_ORIGIN` in the frontend server environment to enable destination search. Search is submit-only and uses a Pakistan country filter, five results, a four-second timeout, a bounded 24-hour cache, and one request at a time with a 1.1-second minimum interval per frontend process. Choose a result to request weather by validated coordinates. The public OpenStreetMap geocoder is not configured by default. For a multi-instance deployment, use a provider and shared limits appropriate to the deployment. See [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/).

## Currency estimation

- `/currency` estimates Pakistani rupee amounts in USD, EUR, GBP, AED, or SAR. It displays the provider timestamp in Pakistan time and identifies cached fallback results. Checkout uses PKR.
- The web server uses the ExchangeRate-API open endpoint with attribution. It holds one rate table per process, coalesces refreshes, and waits at least one hour between attempts. Rates expire after 72 hours from the provider timestamp. The UI shows an unavailable state when no eligible rate is cached.
- Amounts and currency codes are validated. The provider request has a four-second timeout and a 256 KiB response cap. See [ExchangeRate-API Open Access](https://www.exchangerate-api.com/docs/free).

## Phase 13 coverage carried forward

The existing development and production web acceptance journeys cover the new download, including anonymous access, an unconfirmed hold, exact service timestamps, and access after cancellation. Full cross-persona acceptance, accessibility, external sandbox paths, and performance remain Phase 13 gates. See [[11 - Validation and Acceptance]].

## Resume

P12-02 has persisted inquiries and staff triage. External delivery remains open. Continue Phase 12 with the remaining public content and integrations. The other content and integration tasks remain in the implementation plan. Remaining Phase 11 work stays tracked in [[26 - Phase 11 Administration Handoff]]. Phase 7 real gateway acceptance and Phase 10 support automation and SLA policies stay open.

## Verification

Twenty frontend checks passed, including development and production proxy checks and both full-stack acceptance journeys. The final acceptance rerun verified a multilingual title with escaped punctuation and calendar lines within the 75-octet limit. The local preview returned 401 for a signed-out download. The backend remains at the verified schema 14 revision `15acba4`.

All 20 frontend checks passed for the public information pages. Both full-stack acceptance journeys verified that the three routes render for signed-out visitors, with a main landmark, descriptive metadata, valid workflow links, and footer navigation. The local preview returned 200 for each route. A keyboard and assistive technology review remains part of Phase 13.

The public discovery update passed all 20 frontend checks, with both web acceptance journeys rerun on the final build. The local sitemap parsed as XML and all five targets returned 200. Acceptance verified content types, the configured origin despite an untrusted forwarded host, and crawler rules for booking and admin paths.

The listing sitemap update passed all 20 frontend checks. Both web acceptance journeys verified that the index gains a listing sitemap when a listing is published and that an unpublished listing disappears from the generated output. The local preview served the sitemap index. No Rust change or database migration was needed.

The careers workflow passed all 67 local checks on schema 15. Both web journeys verified administrator access, URL validation, draft visibility, publishing, expiry, stale revisions, and terminal archival. The local preview returned 200 for public careers and 401 for signed-out management. Backend commit `a0a4ad0`.

The inquiry queue passed all 67 local checks on schema 16. Both web journeys verified anonymous submission, identical replay, changed-content conflict, denied queue access, and closing and reopening. The local preview returned 200 for contact and 401 for the signed-out queue. Backend commit `f9bf4c7`.

Travel Tips passed the 20 frontend checks. Both web acceptance journeys verified the page, metadata, date-search link, and sitemap entry. The final copy was checked in the local preview and production build.

The inquiry entry links passed all 20 frontend checks. Both web acceptance journeys verified the three redirects, category selection, and existing inquiry submission and triage. The local preview served all three redirects.

The privacy guide passed all 20 frontend checks. Both web acceptance journeys verified the route, metadata, workspace link, and sitemap entry. The local preview and final build included the recorded deletion-request status and the Account page link to Privacy.

The press page passed all 20 frontend checks. Both web acceptance journeys verified the route, metadata, contact link, sitemap entry, and PNG serving. The local preview rendered the download link and returned the logo as PNG.

Weather and currency passed all 23 frontend checks. The two web acceptance journeys verified both routes, invalid input, and sitemap links. Deterministic provider tests verified caching, coalescing, and expired fallback. Live local checks returned weather for Islamabad and a PKR-to-USD estimate with attribution. No Rust change or schema migration was needed.

Destination search passed all 24 frontend checks. A production preview against a local provider fixture rendered a Pakistan-only search result and a coordinate forecast link. A separate live wttr.in request confirmed coordinate lookups. The ordinary local preview has no geocoder configured. Live geocoder acceptance remains open.

## Inquiry filtering and triage audit

The administrator inquiry queue filters new and closed entries by category. Pagination follows the filter and uses the API's `has_more` flag, so a final full page has no next link. The query orders by the full creation timestamp with UUID as a tie-breaker. Closing and reopening retain the current filters. Each inquiry links to Audit History for its reference. The audit projection contains event metadata, with email and message confined to the private queue. This change uses schema 17 without a migration.

Inquiry audit entries now show **Inquiry closed** or **Inquiry reopened**, with the actor’s current display name and a link to the account. The API returns only the two allowed status values. An identical repeated status submission remains a no-op and does not add an event.

Team, Investor Inquiries, and Cookies and Browser Storage passed the
frontend contract, type, lint, production build, and 20 unit checks.
Both PostgreSQL-backed web journeys verified signed-out rendering,
metadata, workflow links, and inclusion in the public sitemap.

Both PostgreSQL-backed web modes verified that the traveler and assigned
provider receive the same calendar snapshot. An unrelated signed-in
account receives 404 with private caching headers and no attachment.
