import { localTime } from "../lib/local-time";
import { useState } from "react";
import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { serverClient } from "../lib/client.server";
import { ApiResponseError } from "../lib/api-client";
import { BookingRows, ServiceMark } from "../components/booking-rows";
import { SymbolIcon, type SymbolName } from "../components/symbol";
import { Arrow } from "../components/brand";
import styles from "../styles/overview.css?url";

type Day = components["schemas"]["BookingDay"];
type Queues = components["schemas"]["ReviewQueues"];
export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Marketplace overview · FindoTrip" }];

const windows = [7, 28, 90] as const;
export async function loader({ request }: LoaderFunctionArgs) {
  const query = new URL(request.url).searchParams;
  const days = windows.find((n) => String(n) === (query.get("days") ?? "7"));
  if (!days || query.getAll("days").length > 1)
    return data(
      {
        overview: null,
        error: "Choose a 7, 28 or 90 day period.",
        recovery: { to: "/admin/overview", label: "Show the last 7 days" },
      },
      { status: 422, headers: headers() },
    );
  try {
    const { data: overview } = await serverClient(request).adminOverview(days);
    return data({ overview, error: null }, { headers: headers() });
  } catch (e) {
    const status =
      e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
    const error =
      status === 401
        ? "Sign in to view the marketplace overview."
        : status === 403
          ? "Administrator access is required."
          : "The overview is temporarily unavailable. Try again shortly.";
    const recovery =
      status === 401
        ? { to: "/login", label: "Sign in" }
        : status === 403
          ? { to: "/workspace", label: "Open your travel workspace" }
          : { to: "/admin/overview?days=" + days, label: "Try again" };
    return data(
      { overview: null, error, recovery },
      { status, headers: headers() },
    );
  }
}
const localDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const count = new Intl.NumberFormat("en-GB");
const label = (day: Day) => localDate.format(new Date(day.date + "T00:00:00Z"));
const series = [
  ["holds", "Holds"],
  ["submitted", "Submitted"],
  ["confirmed", "Confirmed"],
] as const;
const services = [
  ["properties", "Stays", "property"],
  ["vehicles", "Vehicles", "vehicle"],
  ["tours", "Tours", "tour"],
] as const;
const queues: [keyof Queues, string, string, SymbolName][] = [
  ["submitted_providers", "Provider applications", "/admin", "people"],
  [
    "submitted_listings",
    "Listing submissions",
    "/listing-review?status=submitted",
    "listings",
  ],
  ["open_tickets", "Open tickets", "/staff/tickets?state=open", "support"],
  ["pending_reviews", "Reported reviews", "/admin/reviews", "reviews"],
  ["new_inquiries", "New inquiries", "/admin/inquiries?status=new", "mail"],
];

function Activity({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.holds));
  const step = Math.max(1, Math.ceil(max / 4));
  const limit = step * 4;
  const x = (i: number) => i / (days.length - 1);
  const y = (n: number) => 1 - n / limit;
  const points = (key: (typeof series)[number][0]) =>
    days
      .map(
        (d, i) => `${(x(i) * 720).toFixed(2)},${(y(d[key]) * 192).toFixed(2)}`,
      )
      .join(" ");
  const ticks =
    days.length === 7
      ? [0, 1, 2, 3, 4, 5, 6]
      : [0, 0.25, 0.5, 0.75, 1].map((n) => Math.round((days.length - 1) * n));
  return (
    <>
      <div className="activity-totals">
        {series.map(([key, title]) => (
          <div key={key}>
            <span>
              <i data-series={key} />
              {title}
            </span>
            <strong>
              {count.format(days.reduce((sum, day) => sum + day[key], 0))}
            </strong>
          </div>
        ))}
      </div>
      {max === 0 ? (
        <div className="no-activity">
          <SymbolIcon name="reports" size={32} />
          <h3>No holds in this period</h3>
          <p>Choose a longer period to see earlier activity.</p>
        </div>
      ) : (
        <div className="plot-wrap" aria-hidden="true">
          <div
            className="plot"
            onPointerLeave={() => setHover(null)}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              const pos = Math.max(
                0,
                Math.min(1, (e.clientX - box.left) / box.width),
              );
              setHover(Math.round(pos * (days.length - 1)));
            }}
          >
            {[4, 3, 2, 1, 0].map((n) => (
              <div
                className="grid-rule"
                key={n}
                style={{ top: y(n * step) * 100 + "%" }}
              >
                <span>{count.format(n * step)}</span>
              </div>
            ))}
            <svg viewBox="0 0 720 192" preserveAspectRatio="none">
              <defs>
                <linearGradient id="holds-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity=".14" />
                  <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <polygon
                points={`0,192 ${points("holds")} 720,192`}
                fill="url(#holds-fill)"
              />
              {series.map(([key]) => (
                <polyline
                  key={key}
                  points={points(key)}
                  data-series={key}
                  stroke="currentColor"
                  strokeWidth="2.6"
                  vectorEffect="non-scaling-stroke"
                  fill="none"
                  strokeLinejoin="round"
                />
              ))}
            </svg>
            {ticks.map((i) => (
              <span
                className="plot-date"
                key={i}
                style={{ left: x(i) * 100 + "%" }}
              >
                {label(days[i])}
              </span>
            ))}
            {hover !== null && (
              <div className="indicator" style={{ left: x(hover) * 100 + "%" }}>
                <div
                  className="readout"
                  data-side={x(hover) > 0.5 ? "left" : "right"}
                >
                  <strong>{label(days[hover])}</strong>
                  {series.map(([key, title]) => (
                    <span key={key}>
                      {title} <b>{count.format(days[hover][key])}</b>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <details className="chart-table">
        <summary>Daily figures</summary>
        <div
          tabIndex={0}
          role="region"
          aria-label="Daily booking figures"
          className="overflow-x-auto"
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Date (PKT)</th>
                {series.map(([k, t]) => (
                  <th key={k} scope="col">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.date}>
                  <th scope="row">{d.date}</th>
                  {series.map(([key]) => (
                    <td key={key}>{count.format(d[key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function Mix({ days }: { days: Day[] }) {
  const total = days.reduce((sum, day) => sum + day.holds, 0);
  return (
    <section className="account-card mix">
      <h2>Holds by service</h2>
      <p>
        {total === 0
          ? "No holds in this period."
          : "Share of all holds in this period."}
      </p>
      <div className="mix-items">
        {services.map(([key, title, kind]) => {
          const n = days.reduce((sum, day) => sum + day[key], 0);
          return (
            <div className="mix-row" key={key}>
              <ServiceMark kind={kind} />
              <div>
                <div>
                  <span>{title}</span>
                  <strong>{count.format(n)}</strong>
                </div>
                <div className="track">
                  <span
                    data-service={kind}
                    style={{ width: (total ? (100 * n) / total : 0) + "%" }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
export default function Overview() {
  const result = useLoaderData<typeof loader>();
  const { overview, error } = result;
  if (!overview)
    return (
      <main id="main" tabIndex={-1} className="space-y-5">
        <h1>Marketplace overview</h1>
        <p role="alert" className="notice">
          {error}
        </p>
        <Link className="text-link" to={result.recovery.to}>
          {result.recovery.label} <Arrow />
        </Link>
      </main>
    );
  const { days, recent } = overview;
  const tomorrow = new Date(
    Date.parse(days[days.length - 1].date + "T00:00:00Z") + 86400000,
  )
    .toISOString()
    .slice(0, 10);
  return (
    <main id="main" tabIndex={-1} className="overview">
      <div className="page-heading">
        <div>
          <h1>Marketplace overview</h1>
          <p>
            Updated{" "}
            <time dateTime={overview.as_of}>{localTime(overview.as_of)}</time>
          </p>
        </div>
        <nav className="periods" aria-label="Activity period">
          {windows.map((n) => (
            <Link
              key={n}
              aria-current={days.length === n ? "page" : undefined}
              to={`?days=${n}`}
            >
              {n} days
            </Link>
          ))}
        </nav>
      </div>
      <div className="overview-grid">
        <section className="account-card activity-panel">
          <div className="section-heading">
            <h2>Booking activity</h2>
            <Link
              className="text-link"
              to={`/admin/reports?from=${days[0].date}&to=${tomorrow}`}
            >
              Full report <Arrow />
            </Link>
          </div>
          <p>
            Holds created {label(days[0])} – {label(days[days.length - 1])} and
            how many reached each stage.
          </p>
          <Activity days={days} key={days.length} />
        </section>
        <section className="account-card queue-panel">
          <h2>Needs attention</h2>
          <p>Current queues across all dates</p>
          <ul>
            {queues.map(([key, title, to, icon]) => (
              <li key={key}>
                <Link to={to}>
                  <SymbolIcon name={icon} />
                  <span>{title}</span>
                  <strong className={overview.queues[key] ? "waiting" : ""}>
                    {count.format(overview.queues[key])}
                  </strong>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ul>
          <Link className="text-link" to="/admin/operations">
            Check system operations <Arrow />
          </Link>
        </section>
        <section className="account-card recent-panel">
          <div className="section-heading">
            <h2>Recent bookings</h2>
            <Link className="text-link" to="/admin/bookings">
              Booking queue <Arrow />
            </Link>
          </div>
          {recent.length ? (
            <BookingRows area="admin" rows={recent} />
          ) : (
            <p>New holds will appear here once a traveler starts checkout.</p>
          )}
        </section>
        <Mix days={days} />
      </div>
    </main>
  );
}
