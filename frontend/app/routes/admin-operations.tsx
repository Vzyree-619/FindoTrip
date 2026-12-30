import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { ApiResponseError } from "../lib/api-client";
import { serverClient } from "../lib/client.server";
import { localTime } from "../lib/local-time";
import type { components } from "../api/schema";

export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader({ request }: LoaderFunctionArgs) {
  try {
    const client = serverClient(request);
    return data({
      operations: (await client.adminOperations()).data,
      error: null,
    });
  } catch (error) {
    const status =
      error instanceof ApiResponseError && error.status >= 400
        ? error.status
        : 503;
    const message =
      status === 401
        ? "Sign in to view operations."
        : status === 403
          ? "Administrator access is required."
          : "Operations data is temporarily unavailable.";
    return data({ operations: null, error: message }, { status });
  }
}

function Timestamp({ value }: { value?: string | null }) {
  if (!value) return "—";
  return (
    <time dateTime={value} title={value}>
      {localTime(value)}
    </time>
  );
}

function jobStatus(job: components["schemas"]["WorkerJobHealth"]) {
  if (!job.outcome) return ["waiting", "Waiting for first run"];
  if (job.stale) return ["stale", "Stale"];
  if (job.outcome === "ok") return ["ok", "Succeeded"];
  if (job.outcome === "timeout") return ["timeout", "Timed out"];
  return ["error", "Failed"];
}

export default function AdminOperations() {
  const { operations, error } = useLoaderData<typeof loader>();
  const jobs =
    operations?.jobs.map((job) => {
      const [state, label] = jobStatus(job);
      return { ...job, state, label };
    }) ?? [];
  const current = jobs.filter((j) => j.state === "ok").length;
  const waiting = jobs.filter((j) => j.state === "waiting").length;
  const attention = jobs.length - current - waiting;
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-5xl space-y-5 px-6 py-8"
    >
      <div className="page-heading">
        <div>
          <h1>Operations</h1>
          {operations && (
            <p>
              Observed at <Timestamp value={operations.as_of} />
            </p>
          )}
        </div>
        <Link
          to="/admin/operations"
          reloadDocument
          className="action secondary"
        >
          Refresh status
        </Link>
      </div>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {operations && (
        <>
          <section className="account-card space-y-4">
            <h2 id="background-jobs" className="text-xl font-semibold">
              Background jobs
            </h2>
            <dl className="worker-summary">
              <div>
                <dt>Recent success</dt>
                <dd>{current}</dd>
              </div>
              <div>
                <dt>Waiting for first run</dt>
                <dd>{waiting}</dd>
              </div>
              <div>
                <dt>Failed, timed out or stale</dt>
                <dd data-alert={attention > 0}>{attention}</dd>
              </div>
            </dl>
            <div
              role="region"
              aria-labelledby="background-jobs"
              tabIndex={0}
              className="overflow-x-auto"
            >
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th className="p-2" scope="col">
                      Job
                    </th>
                    <th className="p-2" scope="col">
                      Status
                    </th>
                    <th className="p-2" scope="col">
                      Last recorded
                    </th>
                    <th className="p-2" scope="col">
                      Last success
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => (
                    <tr key={job.job}>
                      <th className="p-2 capitalize" scope="row">
                        {job.job.replaceAll("_", " ")}
                      </th>
                      <td className="job-state" data-state={job.state}>
                        {job.label}
                      </td>
                      <td className="p-2">
                        <Timestamp value={job.last_finished_at} />
                      </td>
                      <td className="p-2">
                        <Timestamp value={job.last_succeeded_at} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>Observations older than 45 seconds are marked stale.</p>
          </section>
          <div className="delivery-grid">
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">Booking notifications</h2>
              <dl className="space-y-2">
                <div>
                  <dt>Due now</dt>
                  <dd>{operations.booking_notifications_due}</dd>
                </div>
                <div>
                  <dt>Scheduled for later</dt>
                  <dd>{operations.booking_notifications_scheduled}</dd>
                </div>
                <div>
                  <dt>Retrying</dt>
                  <dd>{operations.booking_notifications_retrying}</dd>
                </div>
                <div>
                  <dt>Earliest due time</dt>
                  <dd>
                    <Timestamp
                      value={operations.oldest_booking_notification_due_at}
                    />
                  </dd>
                </div>
              </dl>
              <p>
                Retrying notifications are included in the due or scheduled
                totals.
              </p>
            </section>
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">Announcements</h2>
              <dl className="space-y-2">
                <div>
                  <dt>Due for delivery</dt>
                  <dd>{operations.announcements_due}</dd>
                </div>
                <div>
                  <dt>Scheduled for later</dt>
                  <dd>{operations.announcements_scheduled}</dd>
                </div>
                <div>
                  <dt>Next scheduled delivery</dt>
                  <dd>
                    <Timestamp value={operations.next_announcement_at} />
                  </dd>
                </div>
              </dl>
              <Link className="underline" to="/staff/broadcasts">
                Manage announcements
              </Link>
            </section>
            <section className="account-card space-y-3">
              <h2 className="text-xl font-semibold">Email delivery</h2>
              <p>
                {operations.mail_delivery_configured
                  ? "Provider delivery configured"
                  : "Development mailbox"}
              </p>
              <dl className="space-y-2">
                <div>
                  <dt>Pending</dt>
                  <dd>{operations.mail_pending}</dd>
                </div>
                <div>
                  <dt>Due now</dt>
                  <dd>{operations.mail_due}</dd>
                </div>
                <div>
                  <dt>Retrying</dt>
                  <dd>{operations.mail_retrying}</dd>
                </div>
                <div>
                  <dt>Accepted by provider in the last 24 hours</dt>
                  <dd>{operations.mail_accepted_last_day}</dd>
                </div>
                <div>
                  <dt>Rejected by provider in the last 24 hours</dt>
                  <dd>{operations.mail_rejected_last_day}</dd>
                </div>
                <div>
                  <dt>Expired or superseded in the last 24 hours</dt>
                  <dd>{operations.mail_expired_last_day}</dd>
                </div>
              </dl>
              <p>
                Due and retrying counts overlap the pending total. Provider
                acceptance records submission for delivery.
              </p>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
