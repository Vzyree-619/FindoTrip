import {
  Form,
  Link,
  data,
  useActionData,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

const api = "/api/v1/admin/chat-reports";
const states = {
  open: "Open",
  escalated: "Escalated",
  dismissed: "Dismissed",
  substantiated: "Substantiated",
};

export const headers = () => ({ "Cache-Control": "private, no-store" });

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") ?? "open";
  const query = new URLSearchParams({ state });
  const after = url.searchParams.get("after");
  if (after) query.set("after", after);
  const base = {
    state,
    csrf: csrfCookie(request),
    reports: [] as components["schemas"]["AbuseReport"][],
    hasMore: false,
    error: null as string | null,
  };
  try {
    const result = await identityRequest(request, api + "?" + query);
    if (!result.response.ok)
      return data(
        {
          ...base,
          error:
            result.response.status === 403 || result.response.status === 401
              ? "Administrator access is required."
              : "The report queue could not be loaded.",
        },
        { status: result.response.status },
      );
    const queue = result.body as components["schemas"]["AbuseReportQueue"];
    return data({ ...base, reports: queue.data, hasMore: queue.has_more });
  } catch {
    return data(
      { ...base, error: "The report queue could not be loaded." },
      { status: 503 },
    );
  }
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const form = await readIdentityForm(request, 4096);
    const id = encodeURIComponent(form.get("report") ?? "");
    const result = await identityRequest(
      request,
      api + "/" + id,
      "POST",
      { decision: form.get("decision"), reason: form.get("reason") },
      false,
      form.get("csrf") ?? "",
    );
    if (!result.response.ok)
      return data(
        {
          error:
            result.response.status === 409
              ? "This report already has a final decision."
              : "The decision could not be saved.",
        },
        { status: result.response.status },
      );
    return data({ error: null, notice: "Decision recorded." });
  } catch {
    return data({ error: "The decision could not be saved." }, { status: 503 });
  }
}

export default function ChatReports() {
  const { state, reports, hasMore, csrf, error } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const next = hasMore ? reports.at(-1)?.id : null;
  return (
    <main className="account-shell">
      <Link className="underline" to="/account">
        Account
      </Link>
      <h1 className="text-3xl font-semibold">Chat moderation</h1>
      {(error ?? result?.error) && <p role="alert">{error ?? result?.error}</p>}
      {result && "notice" in result && <p role="status">{result.notice}</p>}
      {!error && (
        <section className="account-card space-y-4">
          <Form method="get" className="account-form">
            <label className="field">
              Report state
              <select name="state" defaultValue={state}>
                {Object.entries(states).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button>Filter reports</button>
          </Form>
          {reports.length === 0 && <p>No reports on this page.</p>}
          {reports.map((report) => (
            <article className="account-card space-y-2" key={report.id}>
              <h2>Report {report.id}</h2>
              <p className="break-words">Reported account {report.author_id}</p>
              <p className="whitespace-pre-wrap break-words">{report.reason}</p>
              <blockquote className="whitespace-pre-wrap break-words">
                {report.reported_body}
              </blockquote>
              {report.reviewer_id && (
                <p className="break-words">
                  Reviewed by {report.reviewer_id} ·{" "}
                  <Link
                    className="underline"
                    to={`/admin/audit?category=moderation&subject=chat-report%3A${report.id}`}
                  >
                    Decision history
                  </Link>
                </p>
              )}
              {report.review_reason && (
                <p className="whitespace-pre-wrap break-words">
                  {report.review_reason}
                </p>
              )}
              {(report.state === "open" || report.state === "escalated") &&
                csrf && (
                  <Form method="post" className="account-form">
                    <input type="hidden" name="csrf" value={csrf} />
                    <input type="hidden" name="report" value={report.id} />
                    <label className="field">
                      Decision
                      <select name="decision" required defaultValue="">
                        <option value="" disabled>
                          Select a decision
                        </option>
                        {report.state === "open" && (
                          <option value="escalated">Escalate for review</option>
                        )}
                        <option value="dismissed">Dismiss</option>
                        <option value="substantiated">Confirm violation</option>
                      </select>
                    </label>
                    <label className="field">
                      Review reason
                      <textarea
                        name="reason"
                        required
                        minLength={3}
                        maxLength={800}
                      />
                    </label>
                    <button>Record decision</button>
                  </Form>
                )}
            </article>
          ))}
          {next && (
            <Link
              className="underline"
              to={"?" + new URLSearchParams({ state, after: next })}
            >
              More reports
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
