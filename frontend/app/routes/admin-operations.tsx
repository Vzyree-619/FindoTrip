import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { createApiClient, ApiResponseError } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";

export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader({ request }: LoaderFunctionArgs) {
  try {
    const client = createApiClient({
      origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
      cookie: request.headers.get("Cookie"),
    });
    return data({
      operations: (await client.adminOperations()).data,
      error: null,
    });
  } catch (error) {
    const status = error instanceof ApiResponseError ? error.status : 503;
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
  return <time dateTime={value}>{value}</time>;
}

export default function AdminOperations() {
  const { operations, error } = useLoaderData<typeof loader>();
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-5xl space-y-5 px-6 py-8"
    >
      <Link className="underline" to="/admin">
        Administration
      </Link>
      <Link className="ml-4 underline" to="/admin/audit">
        Audit history
      </Link>
      <Link className="ml-4 underline" to="/admin/requests">
        Request diagnostics
      </Link>
      <h1 className="text-3xl font-semibold">Operations</h1>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {operations && (
        <section className="account-card space-y-4">
          <h2 id="background-jobs" className="text-xl font-semibold">
            Background jobs
          </h2>
          <p>
            Observed at <Timestamp value={operations.as_of} />.
          </p>
          <p>
            {operations.booking_notifications_due} booking notifications due for
            delivery.
          </p>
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
                {operations.jobs.map((job) => (
                  <tr key={job.job}>
                    <th className="p-2 capitalize" scope="row">
                      {job.job.replaceAll("_", " ")}
                    </th>
                    <td className="p-2">
                      {!job.outcome
                        ? "Waiting for first run"
                        : job.stale
                          ? "Stale"
                          : job.outcome === "ok"
                            ? "Succeeded"
                            : job.outcome === "timeout"
                              ? "Timed out"
                              : "Failed"}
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
          <Link to="/admin/operations" reloadDocument className="underline">
            Refresh status
          </Link>
        </section>
      )}
    </main>
  );
}
