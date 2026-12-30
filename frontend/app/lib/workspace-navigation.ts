import { bookingArea } from "./booking-links.ts";
import type { SymbolName } from "../components/symbol";
import type { Viewer } from "../components/site";

export type Area = "Administration" | "Provider" | "Traveler";
export type Destination = [path: string, label: string, icon: SymbolName];
export type Section = [label: string, links: Destination[]];

export const adminSections: Section[] = [
  [
    "Marketplace",
    [
      ["/admin/overview", "Overview", "overview"],
      ["/admin", "Provider approvals", "approvals"],
      ["/listing-review", "Listing review", "listings"],
      ["/admin/accounts", "Accounts", "people"],
      ["/admin/bookings", "Booking queue", "booking"],
      ["/admin/bookings/calendar", "Calendar", "calendar"],
      ["/admin/promotions", "Promotions", "promo"],
      ["/finance", "Finance", "money"],
      ["/admin/reports", "Reports", "reports"],
    ],
  ],
  [
    "Support",
    [
      ["/staff/tickets", "Tickets", "support"],
      ["/staff/support", "Visitor inbox", "chat"],
      ["/admin/inquiries", "Inquiries", "mail"],
      ["/admin/reviews", "Guest reviews", "reviews"],
      ["/admin/chat-reports", "Chat moderation", "flag"],
      ["/staff/broadcasts", "Broadcasts", "broadcast"],
      ["/admin/support-automation", "Support automation", "flow"],
    ],
  ],
  [
    "Platform",
    [
      ["/admin/operations", "Operations", "health"],
      ["/admin/audit", "Audit history", "audit"],
      ["/admin/requests", "Request diagnostics", "lookup"],
      ["/admin/careers", "Job postings", "careers"],
      ["/admin/settings", "Settings", "settings"],
    ],
  ],
];

const providerSections: Section[] = [
  [
    "Business",
    [
      ["/manage", "My listings", "listings"],
      ["/bookings?provider=true", "Provider bookings", "booking"],
      ["/manage/performance", "Performance", "reports"],
      ["/finance?mine=true", "Finance", "money"],
      ["/providers", "Enrollment", "approvals"],
    ],
  ],
  [
    "Communication",
    [
      ["/chat", "Messages", "chat"],
      ["/manage/reviews", "Guest reviews", "reviews"],
      ["/tickets", "Support tickets", "support"],
    ],
  ],
];

const travelerSections: Section[] = [
  [
    "My travel",
    [
      ["/workspace", "Workspace", "trail"],
      ["/bookings", "Bookings and vouchers", "booking"],
      ["/chat", "Messages", "chat"],
      ["/announcements", "Announcements", "broadcast"],
    ],
  ],
  [
    "Personal",
    [
      ["/account", "Account", "person"],
      ["/workspace#preferences", "Preferences", "settings"],
      ["/tickets", "Support tickets", "support"],
    ],
  ],
];

export function workspaceArea(
  path: string,
  search: string,
  viewer: Viewer,
): Area {
  if (path.startsWith("/bookings/")) {
    const origin = bookingArea(search);
    if (viewer.admin && origin === "admin") return "Administration";
    if (viewer.provider && origin === "provider") return "Provider";
  }
  if (
    viewer.provider &&
    path === "/finance" &&
    new URLSearchParams(search).get("mine") === "true"
  )
    return "Provider";
  if (
    viewer.admin &&
    (/^\/(admin|staff)(\/|$)/.test(path) ||
      path === "/listing-review" ||
      path === "/finance")
  )
    return "Administration";
  if (
    viewer.provider &&
    (/^\/(manage|providers|inventory)(\/|$)/.test(path) ||
      path === "/finance" ||
      (path === "/bookings" &&
        new URLSearchParams(search).get("provider") === "true"))
  )
    return "Provider";
  return "Traveler";
}
export function workspaceSections(area: Area) {
  if (area === "Administration") return adminSections;
  return area === "Provider" ? providerSections : travelerSections;
}
export function destinationActive(path: string, to: string) {
  if (to.includes("#")) return false;
  const link = to.split("?")[0];
  if (path === "/manage/reviews" || path === "/manage/performance")
    return link === path;
  if (path === "/admin/reports/providers") return link === "/admin/reports";
  return (
    path === link ||
    ([
      "/manage",
      "/bookings",
      "/tickets",
      "/staff/tickets",
      "/admin/accounts",
      "/chat",
      "/staff/support",
    ].includes(link) &&
      path.startsWith(link + "/")) ||
    (link === "/manage" && path.startsWith("/inventory/"))
  );
}
