import { index, route, type RouteConfig } from "@react-router/dev/routes";
export default [
  index("routes/catalog.tsx", { id: "home" }),
  ...["about", "help", "accessibility", "tips", "privacy", "press"].map(
    (path) => route(path, "routes/public-information.tsx", { id: path }),
  ),
  ...[
    "sitemap.xml",
    "sitemap-pages.xml",
    "sitemap-listings.xml",
    "robots.txt",
  ].map((path) => route(path, "routes/crawler-discovery.ts", { id: path })),
  route("careers", "routes/careers.tsx", { id: "careers" }),
  route("admin/careers", "routes/careers.tsx", { id: "admin-careers" }),
  ...["partners", "feedback", "report"].map((path) =>
    route(path, "routes/inquiry-entry.ts", { id: path }),
  ),
  route("contact", "routes/inquiries.tsx", { id: "contact" }),
  route("admin/inquiries", "routes/inquiries.tsx", { id: "admin-inquiries" }),
  route("admin/chat-reports", "routes/chat-reports.tsx"),
  route("currency", "routes/currency.tsx"),
  route("weather", "routes/weather.tsx"),
  route("status", "routes/_index.tsx"),
  ...[
    "bookings",
    "bookings/:id",
    "bookings/:id/voucher",
    "checkout/:quoteId",
  ].map((path) => route(path, "routes/bookings.tsx", { id: path })),
  route("bookings/:id/calendar.ics", "routes/booking-calendar-export.ts"),
  route("finance", "routes/finance.tsx", { id: "finance" }),
  route("bookings/:id/payment", "routes/finance.tsx", {
    id: "booking-payment",
  }),
  route("workspace/export", "routes/workspace-export.ts"),
  ...["tickets", "tickets/:id", "staff/tickets", "staff/tickets/:id"].map(
    (path) => route(path, "routes/tickets.tsx", { id: path }),
  ),
  route("support", "routes/support.tsx", { id: "visitor-support" }),
  route("staff/support", "routes/support.tsx", { id: "staff-support" }),
  route("staff/support/:id", "routes/support.tsx", {
    id: "staff-support-thread",
  }),
  ...[
    "admin/accounts",
    "admin/accounts/:id",
    "admin/bookings",
    "admin/bookings/calendar",
  ].map((path) => route(path, "routes/administration.tsx", { id: path })),
  route("admin/reports", "routes/admin-reports.tsx"),
  route("admin/reports/export", "routes/admin-report-export.ts"),
  route("admin/audit", "routes/admin-audit.tsx"),
  route("admin/audit/export", "routes/admin-audit-export.ts"),
  route("admin/requests", "routes/admin-request-diagnostics.tsx"),
  route("admin/operations", "routes/admin-operations.tsx"),
  route("admin/settings", "routes/platform-settings.tsx"),
  route("announcements", "routes/announcements.tsx", { id: "announcements" }),
  route("staff/broadcasts", "routes/announcements.tsx", {
    id: "staff-broadcasts",
  }),
  route("chat", "routes/chat.tsx", { id: "chat-inbox" }),
  route("chat/:id", "routes/chat.tsx", { id: "chat-conversation" }),
  route("workspace", "routes/workspace.tsx", { id: "workspace" }),
  route("listings/:id/reviews", "routes/workspace.tsx", {
    id: "listing-reviews",
  }),
  route("date-search", "routes/date-search.tsx"),
  ...["inventory/:id", "availability/:id", "quotes/:quoteId"].map((path) =>
    route(path, "routes/inventory.tsx", { id: path }),
  ),
  ...[
    "catalog",
    "listings/:id",
    "hosts/:id",
    "manage",
    "manage/new/:kind",
    "manage/:id",
    "listing-review",
  ].map((path) => route(path, "routes/catalog.tsx", { id: path })),
  route("account-appeal", "routes/account-appeal.tsx"),
  ...["login", "register", "reset", "account", "providers", "admin"].map(
    (path) => route(path, "routes/account.tsx", { id: path }),
  ),
] satisfies RouteConfig;
