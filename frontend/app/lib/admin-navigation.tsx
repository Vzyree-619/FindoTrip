import { NavLink, useLocation } from "react-router";

const sections = [
  {
    label: "Marketplace",
    links: [
      ["/admin", "Provider approvals"],
      ["/admin/accounts", "Accounts"],
      ["/listing-review", "Listing review"],
      ["/admin/bookings", "Booking queue"],
      ["/admin/promotions", "Promotions"],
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

function AdminSections({ className }: { className: string }) {
  return (
    <div className={className}>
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
    </div>
  );
}

export function AdminNavigation() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Administration" className="account-card my-4 max-sm:p-3">
      <details
        className="sm:hidden"
        key={pathname}
        onKeyDown={(event) => {
          const menu = event.currentTarget;
          if (event.key !== "Escape" || !menu.open) return;
          event.preventDefault();
          menu.open = false;
          menu.querySelector("summary")?.focus();
        }}
      >
        <summary className="min-h-10 cursor-pointer rounded px-2 py-2 font-semibold">
          Administration menu
        </summary>
        <AdminSections className="mt-3 grid gap-3 px-2" />
      </details>
      <AdminSections className="hidden gap-4 sm:grid sm:grid-cols-3" />
    </nav>
  );
}
