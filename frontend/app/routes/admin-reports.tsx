import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { createApiClient, ApiResponseError } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";

export const headers = () => ({ "Cache-Control": "no-store" });
const pakistanDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Karachi",
});
const decimal = new Intl.NumberFormat("en-PK", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
function money(minor: string) {
  const amount = BigInt(minor);
  const absolute = amount < 0 ? -amount : amount;
  const whole = absolute / 100n;
  const cents = (absolute % 100n).toString().padStart(2, "0");
  return `${amount < 0 ? "−" : ""}${decimal.format(whole).replace(/00$/, cents)}`;
}
function isDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return (
    Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day
  );
}

export async function loader({ request }: LoaderFunctionArgs) {
  const q = new URL(request.url).searchParams;
  const now = Date.now();
  const from = q.get("from") ?? pakistanDay.format(now - 29 * 86400000);
  const to = q.get("to") ?? pakistanDay.format(now + 86400000);
  if (!isDay(from) || !isDay(to))
    return data(
      { from, to, report: null, error: "Choose valid report dates." },
      { status: 422 },
    );
  try {
    const client = createApiClient({
      origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
      cookie: request.headers.get("Cookie"),
    });
    const report = (
      await client.adminReport(`${from}T00:00:00+05:00`, `${to}T00:00:00+05:00`)
    ).data;
    return data({ from, to, report, error: null });
  } catch (error) {
    const status = error instanceof ApiResponseError ? error.status : 503;
    const message =
      status === 401
        ? "Sign in to view reports."
        : status === 403
          ? "Administrator access is required."
          : status === 422
            ? "Choose a date range of 1 to 93 days."
            : "Reports are temporarily unavailable.";
    return data({ from, to, report: null, error: message }, { status });
  }
}

export default function AdminReports() {
  const { from, to, report, error } = useLoaderData<typeof loader>();
  return (
    <main id="main" className="mx-auto max-w-5xl space-y-5 px-6 py-8">
      <Link className="underline" to="/admin">
        Administration
      </Link>
      <h1 className="text-3xl font-semibold">Platform reports</h1>
      {error ? (
        <p className="notice" role="alert">
          {error}
        </p>
      ) : null}
      {report && (
        <>
          <Form method="get" className="account-card account-form">
            <label className="field">
              Start date
              <input type="date" name="from" defaultValue={from} required />
            </label>
            <label className="field">
              End date (exclusive)
              <input type="date" name="to" defaultValue={to} required />
            </label>
            <p>Dates use Pakistan time.</p>
            <button>Run report</button>
          </Form>
          <p>
            Data as of <time dateTime={report.as_of}>{report.as_of}</time>.
          </p>
          <section className="account-card space-y-3">
            <h2 className="text-xl font-semibold">
              Booking and payment totals
            </h2>
            <p>
              Gross at first confirmation: {report.currency}{" "}
              {money(report.gross_confirmed_minor)}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr>
                    {[
                      "Method",
                      "Collected",
                      "Refunded",
                      "Net collected",
                      "Undated refunds",
                    ].map((h) => (
                      <th className="p-2" key={h} scope="col">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.payments.map((row) => (
                    <tr key={row.method}>
                      <th className="p-2" scope="row">
                        {row.method === "stripe"
                          ? "Stripe"
                          : "Confirmed offline"}
                      </th>
                      <td className="p-2">{money(row.collected_minor)}</td>
                      <td className="p-2">{money(row.refunded_minor)}</td>
                      <td className="p-2">{money(row.net_minor)}</td>
                      <td className="p-2">{row.undated_refunds}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Amounts are in PKR. Refunds count on the recorded completion date.
              The undated count covers all history.
            </p>
          </section>
          <section className="account-card space-y-3">
            <h2 className="text-xl font-semibold">
              Holds created in this period
            </h2>
            <p>
              {report.bookings.holds_created} created ·{" "}
              {report.bookings.submitted} submitted ·{" "}
              {report.bookings.confirmed} ever confirmed ·{" "}
              {report.bookings.cancelled} cancelled by period end
            </p>
          </section>
          <section className="account-card space-y-3">
            <h2 className="text-xl font-semibold">
              Tickets opened in this period
            </h2>
            <p>
              {report.support.opened} opened · {report.support.replied} received
              a staff reply by period end
            </p>
            <p>
              Mean time to first staff reply:{" "}
              {report.support.mean_first_reply_seconds == null
                ? "No replies in this period"
                : `${report.support.mean_first_reply_seconds} seconds`}
            </p>
          </section>
        </>
      )}
      {!report && error === "Choose a date range of 1 to 93 days." && (
        <Link to="/admin/reports" className="underline">
          Reset report dates
        </Link>
      )}
    </main>
  );
}
