import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { readAdminReport } from "../lib/admin-report.server";
import { Arrow } from "../components/brand";
import { percentage } from "../lib/report-rate";
import { useFeedbackFocus } from "../lib/feedback-focus";

export const headers = () => ({ "Cache-Control": "no-store" });
import { price as money } from "../lib/listing";
import { localTime } from "../lib/local-time";

function utilization(booked: number, capacity: number) {
  if (capacity === 0) return "No configured capacity in this period";
  return `${booked} of ${capacity} booked (${((100 * booked) / capacity).toFixed(1)}%)`;
}

function conversion(numerator: number, denominator: number) {
  const rate = percentage(numerator, denominator);
  return rate !== null
    ? `${numerator} of ${denominator} (${rate}%)`
    : "No eligible bookings in this period";
}

export async function loader({ request }: LoaderFunctionArgs) {
  const { status, ...report } = await readAdminReport(request);
  return data(report, { status });
}

export default function AdminReports() {
  const { from, to, target, report, error } = useLoaderData<typeof loader>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(error);
  const history = report?.historical_utilization;
  const sum = (field: "collected_minor" | "net_minor" | "refunded_minor") =>
    money(
      (
        report?.payments.reduce(
          (amount, row) => amount + BigInt(row[field]),
          0n,
        ) ?? 0n
      ).toString(),
    );
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-5xl space-y-5 px-6 py-8"
    >
      <div className="page-heading">
        <div>
          <h1>Platform reports</h1>
          {report && (
            <p>
              Data as of{" "}
              <time dateTime={report.as_of}>{localTime(report.as_of)}</time>
            </p>
          )}
        </div>
        {report && (
          <a
            className="action secondary"
            href={`/admin/reports/export?${new URLSearchParams({ from, to, reply_target_hours: target })}`}
          >
            Download CSV
          </a>
        )}
      </div>
      {error ? (
        <p ref={feedback} tabIndex={-1} className="notice" role="alert">
          {error}
        </p>
      ) : null}
      {(report || error?.startsWith("Choose")) && (
        <Form
          key={from + to + target}
          method="get"
          className="account-card account-form"
        >
          <label className="field">
            Start date
            <input type="date" name="from" defaultValue={from} required />
          </label>
          <label className="field">
            End date (exclusive)
            <input type="date" name="to" defaultValue={to} required />
          </label>
          <label className="field">
            Support reply target (elapsed hours)
            <input
              type="number"
              name="reply_target_hours"
              min={1}
              max={168}
              defaultValue={target}
              required
            />
          </label>
          <p>
            Dates use Pakistan time. Choose up to 93 days. The end date is
            excluded.
          </p>
          <button>Run report</button>
        </Form>
      )}
      {report && (
        <>
          <section className="account-card space-y-3">
            <h2 id="payment-totals" className="text-xl font-semibold">
              Booking and payment totals
            </h2>
            <dl className="financial-summary">
              <div>
                <dt>Gross at first confirmation</dt>
                <dd>
                  {report.currency} {money(report.gross_confirmed_minor)}
                </dd>
              </div>
              <div>
                <dt>Collected</dt>
                <dd>
                  {report.currency} {sum("collected_minor")}
                </dd>
              </div>
              <div>
                <dt>Refunded</dt>
                <dd>
                  {report.currency} {sum("refunded_minor")}
                </dd>
              </div>
              <div>
                <dt>Net collected</dt>
                <dd>
                  {report.currency} {sum("net_minor")}
                </dd>
              </div>
            </dl>
            <div
              role="region"
              aria-labelledby="payment-totals"
              tabIndex={0}
              className="overflow-x-auto"
            >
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
          <div className="report-grid">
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
              <dl>
                <dt>Holds submitted</dt>
                <dd>
                  {conversion(
                    report.bookings.submitted,
                    report.bookings.holds_created,
                  )}
                </dd>
                <dt>Submissions confirmed</dt>
                <dd>
                  {conversion(
                    report.bookings.confirmed_after_submission,
                    report.bookings.submitted,
                  )}
                </dd>
                <dt>Confirmed bookings later cancelled</dt>
                <dd>
                  {conversion(
                    report.bookings.cancelled_after_confirmation,
                    report.bookings.confirmed,
                  )}
                </dd>
              </dl>
            </section>
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">Provider responses</h2>
              <p>
                {report.provider_response.responded} of{" "}
                {report.provider_response.submitted} requests submitted in this
                period were accepted or rejected by their provider before the
                cutoff.
                {report.provider_response.submitted > 0 &&
                  ` (${((100 * report.provider_response.responded) / report.provider_response.submitted).toFixed(1)}%)`}
              </p>
              <p>
                Mean time to decision:{" "}
                {report.provider_response.mean_response_seconds == null
                  ? "No provider decisions recorded"
                  : `${report.provider_response.mean_response_seconds} seconds`}
              </p>
              <Link
                className="text-link"
                to={
                  "/admin/reports/providers?" +
                  new URLSearchParams({ from, to })
                }
              >
                View by provider <Arrow />
              </Link>
            </section>
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">
                Booked capacity by service date
              </h2>
              <dl>
                <dt>Room nights</dt>
                <dd>
                  {utilization(
                    report.utilization.room_nights_booked,
                    report.utilization.room_nights_capacity,
                  )}
                </dd>
                <dt>Shared tour seats</dt>
                <dd>
                  {utilization(
                    report.utilization.shared_seats_booked,
                    report.utilization.shared_seats_capacity,
                  )}
                </dd>
              </dl>
              <p>
                Uses current configured capacity and confirmed or completed
                bookings, including future service dates in the selected range.
              </p>
            </section>
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">
                Historical booked utilization
              </h2>
              {history ? (
                <>
                  <p>
                    Covered service dates from {history.from}
                    {" through "}
                    {history.to} (exclusive).
                  </p>
                  <dl>
                    <dt>Room nights</dt>
                    <dd>
                      {utilization(
                        history.totals.room_nights_booked,
                        history.totals.room_nights_capacity,
                      )}
                    </dd>
                    <dt>Shared tour seats</dt>
                    <dd>
                      {utilization(
                        history.totals.shared_seats_booked,
                        history.totals.shared_seats_capacity,
                      )}
                    </dd>
                  </dl>
                  <p>
                    Capacity and confirmed bookings at service start. Outcomes
                    use booking-level records available when this report ran.
                  </p>
                  <p>
                    Individual attendance is unavailable. Completed and no-show
                    figures count booked units according to the booking outcome.
                  </p>
                  <p>
                    Room nights by outcome:{" "}
                    {history.outcomes.room_nights_completed} completed ·{" "}
                    {history.outcomes.room_nights_no_show} no-show
                  </p>
                  <p>
                    Shared seats by outcome:{" "}
                    {history.outcomes.shared_seats_completed} completed ·{" "}
                    {history.outcomes.shared_seats_no_show} no-show
                  </p>
                </>
              ) : (
                <p>
                  No covered past service dates in this period. Capacity history
                  begins {report.historical_capacity_since}.
                </p>
              )}
            </section>
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">
                Tickets opened in this period
              </h2>
              <p>
                {report.support.opened} opened · {report.support.replied}{" "}
                received a staff reply by period end
              </p>
              <p>
                Within the {report.support.reply_target_hours}-hour target:{" "}
                {report.support.within_target}
                {" · "}Missed: {report.support.missed_target}
                {" · "}Awaiting deadline: {report.support.awaiting_deadline}
              </p>
              <p>
                Mean time to first staff reply:{" "}
                {report.support.mean_first_reply_seconds == null
                  ? "No replies in this period"
                  : `${report.support.mean_first_reply_seconds} seconds`}
              </p>
            </section>
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">
                Business-hours support SLA
              </h2>
              {report.support_sla.length === 0 && (
                <p>No tickets opened in this period.</p>
              )}
              <ul className="space-y-2">
                {report.support_sla.map((row) => (
                  <li key={row.policy_version ?? "untracked"}>
                    {row.policy_version == null ? (
                      <p>No policy applied · {row.opened} opened</p>
                    ) : (
                      <>
                        <h3>
                          Policy version {row.policy_version} · {row.opened}{" "}
                          opened
                        </h3>
                        <p>
                          {row.met} on time · {row.late} late · {row.overdue}{" "}
                          overdue · {row.awaiting} awaiting deadline ·{" "}
                          {row.resolved_without_reply} resolved without a public
                          reply
                        </p>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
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
