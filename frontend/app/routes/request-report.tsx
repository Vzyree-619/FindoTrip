import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import type { components } from "../api/schema";
import { Arrow } from "../components/brand";
import { bookingLink } from "../lib/booking-links";
import { localTime } from "../lib/local-time";
import { percentage } from "../lib/report-rate";
import { requestReportQuery } from "../lib/report-window";
import { readRequestReport } from "../lib/request-report.server";
import { useFeedbackFocus } from "../lib/feedback-focus";
import styles from "../styles/request-report.css?url";

export const headers = () => ({ "Cache-Control": "private, no-store" });
export const links = () => [{ rel: "stylesheet", href: styles }];
const title = (staff: boolean) =>
  staff ? "Provider responses" : "Listing performance";
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: title(!!data?.staff) + " · FindoTrip" },
];
export async function loader({ request }: LoaderFunctionArgs) {
  const result = await readRequestReport(request);
  return data(result, { status: result.status, headers: headers() });
}

type Outcomes = components["schemas"]["RequestOutcomes"];
const number = new Intl.NumberFormat("en-GB");
const states = [
  ["accepted", "Accepted"],
  ["declined", "Declined"],
  ["awaiting", "Awaiting decision"],
  ["cancelled", "Cancelled first"],
  ["expired", "Expired"],
  ["decided_elsewhere", "Other decision"],
] as const;

function elapsed(seconds?: number | null) {
  if (seconds == null) return "No decisions";
  if (seconds < 60) return seconds + " sec";
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return Math.floor(hours / 24) + "d " + (hours % 24) + "h";
  return hours
    ? hours + "h " + (minutes % 60) + "m"
    : minutes + "m " + (seconds % 60) + "s";
}

function Distribution({ outcomes: o }: { outcomes: Outcomes }) {
  return (
    <section className="account-card request-mix">
      <div className="section-heading">
        <h2>Request outcomes</h2>
        <span>{number.format(o.submitted)} submitted</span>
      </div>
      {o.submitted > 0 ? (
        <>
          <div className="outcome-strip" aria-hidden="true">
            {states.map(([key]) =>
              o[key] ? (
                <span
                  key={key}
                  data-outcome={key}
                  style={{ flexGrow: o[key] }}
                />
              ) : null,
            )}
          </div>
          <dl className="outcome-list">
            {states.map(([key, name]) => (
              <div key={key}>
                <dt>
                  <i data-outcome={key} aria-hidden="true" />
                  {name}
                </dt>
                <dd>{number.format(o[key])}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="section-note">
          No requests were submitted for these dates and service.
        </p>
      )}
    </section>
  );
}

function decisions(o: Outcomes) {
  const rate = percentage(o.accepted + o.declined, o.submitted);
  return rate === null ? "No submissions" : rate + "%";
}

function Group({
  row,
  staff,
}: {
  row: components["schemas"]["RequestGroup"];
  staff: boolean;
}) {
  const { id, label, outcomes: o, oldest_waiting: oldest } = row;
  return (
    <article className="request-row">
      <div>
        <h3>
          <Link
            to={
              (staff ? "/admin/accounts/" : "/manage/") + encodeURIComponent(id)
            }
          >
            {label}
          </Link>
        </h3>
        <p className="section-note">
          {o.submitted} submitted · {o.accepted} accepted · {o.declined}{" "}
          declined
        </p>
      </div>
      <div className="row-response">
        <span>Response rate</span>
        <strong>{decisions(o)}</strong>
      </div>
      <div className="row-response">
        <span>Mean time</span>
        <strong>{elapsed(o.mean_response_seconds)}</strong>
      </div>
      <div className="row-waiting">
        {oldest ? (
          <>
            <b>{number.format(o.awaiting)} awaiting</b>
            <Link
              className="text-link"
              aria-label={"Open oldest request for " + label}
              to={bookingLink(oldest.booking_id, staff ? "admin" : "provider")}
            >
              Open oldest <Arrow />
            </Link>
          </>
        ) : (
          <span>None awaiting</span>
        )}
      </div>
      <details>
        <summary>
          Outcome details<span className="sr-only"> for {label}</span>
        </summary>
        {oldest && (
          <p>
            Earliest unanswered request submitted{" "}
            <time dateTime={oldest.submitted_at}>
              {localTime(oldest.submitted_at)}
            </time>
            .
          </p>
        )}
        <p>
          {o.cancelled} cancelled before a decision · {o.expired} expired ·{" "}
          {o.decided_elsewhere} decided by someone else
        </p>
      </details>
    </article>
  );
}

export default function RequestReport() {
  const { staff, base, filters, report, error, status } =
    useLoaderData<typeof loader>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(error);
  const { from, to, kind, waiting, after } = filters;
  const noun = staff ? "providers" : "listings";
  const allowed = status !== 401 && status !== 403;
  const currentQuery = requestReportQuery(filters, after);
  const retry =
    status === 401
      ? "/login"
      : status === 403
        ? "/workspace"
        : status === 422
          ? base
          : base + currentQuery;
  return (
    <main id="main" tabIndex={-1} className="request-report space-y-5">
      <div className="page-heading">
        <div>
          <h1>{title(staff)}</h1>
          {report && (
            <p>
              {staff ? "Marketplace" : "Your listings"} · Updated{" "}
              <time dateTime={report.as_of}>{localTime(report.as_of)}</time>
            </p>
          )}
        </div>
        {allowed && (
          <div className="wrap-actions">
            <Link
              className="text-link"
              to={
                staff
                  ? "/admin/reports?" + new URLSearchParams({ from, to })
                  : "/bookings?provider=true&status=requested"
              }
            >
              {staff ? "Platform reports" : "Current requests"} <Arrow />
            </Link>
            {!!report?.groups.length && (
              <a
                className="action secondary"
                href={base + "/export" + currentQuery}
              >
                Export this page
              </a>
            )}
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="notice" ref={feedback} tabIndex={-1}>
          {error}{" "}
          <Link className="underline" to={retry}>
            {status === 401
              ? "Sign in"
              : status === 403
                ? "Open workspace"
                : status === 422
                  ? "Reset filters"
                  : "Retry"}
          </Link>
        </p>
      )}
      {allowed && (
        <Form
          method="get"
          key={currentQuery}
          className="request-filters account-card"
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
            Service
            <select name="kind" defaultValue={kind ?? ""}>
              <option value="">All services</option>
              <option value="property">Stays</option>
              <option value="vehicle">Vehicles</option>
              <option value="tour">Tours</option>
            </select>
          </label>
          {waiting && <input type="hidden" name="waiting" value="true" />}
          <button className="action">Run report</button>
          <p>
            Choose up to 93 days in Pakistan time. The end date is excluded.
          </p>
        </Form>
      )}
      {report && (
        <>
          <div className="request-summary">
            <Distribution outcomes={report.outcomes} />
            <section className="account-card response-summary">
              <h2>Provider decisions</h2>
              <dl>
                <div>
                  <dt>Response rate</dt>
                  <dd>{decisions(report.outcomes)}</dd>
                </div>
                <div>
                  <dt>Mean time to decision</dt>
                  <dd>{elapsed(report.outcomes.mean_response_seconds)}</dd>
                </div>
              </dl>
            </section>
          </div>
          <section
            className="account-card report-groups"
            id="groups"
            tabIndex={-1}
          >
            <div className="section-heading">
              <h2>
                {staff ? "By provider" : "By listing"}{" "}
                <span>({number.format(report.matches)})</span>
              </h2>
              <nav aria-label={"Filter " + noun}>
                {([false, true] as const).map((flag) => (
                  <Link
                    key={String(flag)}
                    to={
                      base +
                      requestReportQuery({ ...filters, waiting: flag }) +
                      "#groups"
                    }
                    aria-current={waiting === flag ? "page" : undefined}
                  >
                    {flag ? "With requests waiting" : "All"}
                  </Link>
                ))}
              </nav>
            </div>
            {waiting && (
              <p className="section-note">
                This filter changes the list only. Totals above include all{" "}
                {noun} in the period.
              </p>
            )}
            {!report.groups.length && (
              <p className="section-note">
                {after
                  ? "No more results on this page."
                  : waiting
                    ? "No " + noun + " had requests waiting at the cutoff."
                    : "No " + noun + " match these dates and service."}
              </p>
            )}
            {report.groups.map((row) => (
              <Group key={row.id} row={row} staff={staff} />
            ))}
            {(after || report.next_after) && (
              <nav className="report-pages" aria-label="Report pages">
                {after && (
                  <Link
                    to={base + requestReportQuery(filters) + "#groups"}
                    className="text-link"
                  >
                    First page
                  </Link>
                )}
                {report.next_after && (
                  <Link
                    to={
                      base +
                      requestReportQuery(filters, report.next_after) +
                      "#groups"
                    }
                    rel="next"
                    className="text-link"
                  >
                    Next {noun} <Arrow />
                  </Link>
                )}
              </nav>
            )}
          </section>
          <details className="account-card request-definitions">
            <summary>How these figures are calculated</summary>
            <p>
              Each request counts once by submission date. Its first decision,
              cancellation or expiry before the earlier of the end date and the
              update time determines its outcome. A later cancellation leaves
              the original decision intact.
            </p>
            <p>
              Response rate is provider acceptances plus declines divided by all
              submissions. Mean time uses only those provider decisions. Other
              decisions include staff confirmations. Awaiting means no outcome
              was recorded by the cutoff. Open a booking to check its current
              state.
            </p>
            <p>
              The CSV contains the displayed groups and their counts at download
              time. Names reflect current account or listing names. Dates in the
              CSV include time zone offsets.
            </p>
          </details>
        </>
      )}
    </main>
  );
}
