import {
  index,
  layout,
  route,
  type RouteConfig,
} from "@react-router/dev/routes";

export default [
  index("routes/explore.tsx", { id: "home" }),
  ...["catalog", "listings/:id", "hosts/:id"].map((path) =>
    route(path, "routes/explore.tsx", { id: path }),
  ),
  ...[
    "about",
    "help",
    "accessibility",
    "tips",
    "privacy",
    "press",
    "team",
    "investors",
    "cookies",
  ].map((path) => route(path, "routes/public-information.tsx", { id: path })),
  ...[
    "sitemap.xml",
    "sitemap-pages.xml",
    "sitemap-listings.xml",
    "robots.txt",
  ].map((path) => route(path, "routes/crawler-discovery.ts", { id: path })),
  route("careers", "routes/careers.tsx", { id: "careers" }),
  ...["partners", "feedback", "report"].map((path) =>
    route(path, "routes/inquiry-entry.ts", { id: path }),
  ),
  route("contact", "routes/inquiries.tsx", { id: "contact" }),
  route("currency", "routes/currency.tsx"),
  route("weather", "routes/weather.tsx"),
  route("status", "routes/_index.tsx"),
  route("support", "routes/support.tsx", { id: "visitor-support" }),
  route("listings/:id/reviews", "routes/listing-reviews.tsx", {
    id: "listing-reviews",
  }),
  route("date-search", "routes/date-search.tsx"),
  route("availability/:id", "routes/availability.tsx", {
    id: "availability/:id",
  }),
  route("account-appeal", "routes/account-appeal.tsx"),
  ...["login", "register", "reset"].map((path) =>
    route(path, "routes/account.tsx", { id: path }),
  ),

  // Downloads carry their own content types and access checks.
  route("bookings/:id/calendar.ics", "routes/booking-calendar-export.ts"),
  route("workspace/export", "routes/workspace-export.ts"),
  route("admin/reports/providers/export", "routes/request-report-export.ts", {
    id: "provider-responses-export",
  }),
  route("manage/performance/export", "routes/request-report-export.ts", {
    id: "listing-responses-export",
  }),
  route("admin/reports/export", "routes/admin-report-export.ts"),
  route("admin/audit/export", "routes/admin-audit-export.ts"),

  // Keep workspace navigation, icons and dashboard CSS off public pages.
  layout("routes/dashboard-layout.tsx", { id: "dashboard" }, [
    route("admin", "routes/admin-applications.tsx", { id: "admin" }),
    ...["account", "providers"].map((path) =>
      route(path, "routes/account.tsx", { id: path }),
    ),
    route("admin/reviews", "routes/review-queue.tsx", {
      id: "moderation-reviews",
    }),
    route("manage/reviews", "routes/review-queue.tsx", {
      id: "provider-reviews",
    }),
    route("workspace", "routes/workspace.tsx", { id: "workspace" }),
    ...["manage/new/:kind", "manage/:id"].map((path) =>
      route(path, "routes/listing-editor.tsx", { id: path }),
    ),
    ...["manage", "listing-review"].map((path) =>
      route(path, "routes/catalog.tsx", { id: path }),
    ),
    route("inventory/:id", "routes/inventory.tsx", { id: "inventory/:id" }),
    route("quotes/:quoteId", "routes/availability.tsx", {
      id: "quotes/:quoteId",
    }),
    ...[
      "bookings",
      "bookings/:id",
      "bookings/:id/voucher",
      "checkout/:quoteId",
    ].map((path) => route(path, "routes/bookings.tsx", { id: path })),
    route("finance", "routes/finance.tsx", { id: "finance" }),
    route("bookings/:id/payment", "routes/finance.tsx", {
      id: "booking-payment",
    }),
    ...["tickets", "tickets/:id", "staff/tickets", "staff/tickets/:id"].map(
      (path) => route(path, "routes/tickets.tsx", { id: path }),
    ),
    route("staff/support", "routes/support.tsx", { id: "staff-support" }),
    route("staff/support/:id", "routes/support.tsx", {
      id: "staff-support-thread",
    }),
    route("staff/broadcasts", "routes/announcements.tsx", {
      id: "staff-broadcasts",
    }),
    route("announcements", "routes/announcements.tsx", { id: "announcements" }),
    route("chat", "routes/chat.tsx", { id: "chat-inbox" }),
    route("chat/:id", "routes/chat.tsx", { id: "chat-conversation" }),

    route("admin/overview", "routes/admin-overview.tsx"),
    ...[
      "admin/accounts",
      "admin/accounts/:id",
      "admin/bookings",
      "admin/bookings/calendar",
    ].map((path) => route(path, "routes/administration.tsx", { id: path })),
    route("admin/careers", "routes/careers.tsx", { id: "admin-careers" }),
    route("admin/promotions", "routes/admin-promotions.tsx"),
    route("admin/inquiries", "routes/inquiries.tsx", { id: "admin-inquiries" }),
    route("admin/chat-reports", "routes/chat-reports.tsx"),
    route("admin/reports/providers", "routes/request-report.tsx", {
      id: "provider-responses",
    }),
    route("manage/performance", "routes/request-report.tsx", {
      id: "listing-responses",
    }),
    route("admin/reports", "routes/admin-reports.tsx"),
    route("admin/audit", "routes/admin-audit.tsx"),
    route("admin/requests", "routes/admin-request-diagnostics.tsx"),
    route("admin/operations", "routes/admin-operations.tsx"),
    route("admin/support-automation", "routes/support-automation.tsx"),
    route("admin/settings", "routes/platform-settings.tsx"),
  ]),
] satisfies RouteConfig;
