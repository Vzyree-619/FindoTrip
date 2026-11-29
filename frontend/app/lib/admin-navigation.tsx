import { NavLink } from "react-router";

const sections = [
  {
    label: "Marketplace",
    links: [
      ["/admin", "Provider approvals"],
      ["/admin/accounts", "Accounts"],
      ["/listing-review", "Listing review"],
      ["/admin/bookings", "Booking queue"],
      ["/admin/bookings/calendar", "Booking calendar"],
      ["/finance", "Finance"],
    ],
  },
  {
    label: "Platform",
    links: [
      ["/admin/reports", "Reports"],
      ["/admin/settings", "Platform settings"],
      ["/admin/operations", "Operations"],
      ["/admin/audit", "Audit history"],
      ["/admin/requests", "Request diagnostics"],
      ["/admin/careers", "Job postings"],
    ],
  },
  {
    label: "Support",
    links: [
      ["/staff/tickets", "Tickets"],
      ["/admin/support-automation", "Support automation"],
      ["/admin/inquiries", "Inquiries"],
      ["/admin/chat-reports", "Chat moderation"],
    ],
  },
];

export function AdminNavigation() {
  return (
    <nav
      aria-label="Administration"
      className="account-card my-4 grid gap-4 sm:grid-cols-3"
    >
      {sections.map(({ label, links }) => (
        <div key={label}>
          <p className="font-semibold">{label}</p>
          <ul className="mt-1 flex flex-wrap gap-x-3">
            {links.map(([to, title]) => (
              <li key={to}>
                <NavLink
                  end={to !== "/admin/accounts" && to !== "/staff/tickets"}
                  to={to}
                  className={({ isActive }) =>
                    `inline-flex min-h-10 items-center underline ${isActive ? "font-semibold" : ""}`
                  }
                >
                  {title}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
