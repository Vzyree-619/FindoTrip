import {
  data,
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { Arrow } from "../components/brand";
import { ApiResponseError } from "../lib/api-client";
import { serverClient } from "../lib/client.server";
import { useFeedbackFocus } from "../lib/feedback-focus";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";
import { localTime } from "../lib/local-time";
import { useViewer } from "../root";

export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Provider applications · FindoTrip" }];

const statuses = [
  ["submitted", "Awaiting decision"],
  ["changes_requested", "Changes requested"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
  ["draft", "Drafts"],
  ["all", "All applications"],
] as const;

function explain(code: number) {
  switch (code) {
    case 401:
      return "Sign in to review provider applications.";
    case 403:
      return "Administrator permission is required to review applications.";
    case 409:
      return "This application has changed or belongs to your account. Refresh the queue before deciding.";
    case 422:
      return "Check the application status and page link.";
    default:
      return "Provider applications are temporarily unavailable. Please try again.";
  }
}

export async function loader({ request }: LoaderFunctionArgs) {
  const q = new URL(request.url).searchParams;
  const status = q.get("status") ?? "submitted";
  const before = q.get("before") ?? undefined;
  try {
    if (
      !statuses.some(([key]) => key === status) ||
      q.getAll("before").length > 1 ||
      q.getAll("status").length > 1 ||
      (before?.length ?? 0) > 128
    )
      return data(
        { error: explain(422), code: 422 },
        { status: 422, headers: headers() },
      );
    const page = await serverClient(request).adminEnrollments({
      status: status === "all" ? undefined : status,
      before,
      limit: 12,
    });
    return data(
      {
        error: null,
        rows: page.data,
        next: page.next_before,
        csrf: csrfCookie(request),
        status,
        hasPrevious: !!before,
      },
      { headers: headers() },
    );
  } catch (e) {
    const code =
      e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
    return data(
      { error: explain(code), code },
      { status: code, headers: headers() },
    );
  }
}

export async function action({ request }: ActionFunctionArgs) {
  const fail = (status: number, error = explain(status)) =>
    data({ error, message: null }, { status, headers: headers() });
  if (request.headers.get("Origin") !== publicOrigin())
    return fail(403, "The security check failed.");
  let form: URLSearchParams;
  try {
    form = await readIdentityForm(request);
  } catch {
    return fail(413, "The form is too large or has an unsupported format.");
  }
  const id = form.get("id") ?? "";
  const decision = form.get("decision") ?? "";
  const reason = form.get("reason")?.trim() ?? "";
  if (
    form.get("intent") !== "decision" ||
    !/^[0-9a-f-]{36}$/i.test(id) ||
    !["approved", "changes_requested", "rejected"].includes(decision) ||
    reason.length < 3 ||
    reason.length > 1000
  )
    return fail(
      422,
      "Choose a decision and give a reason of 3 to 1,000 characters.",
    );
  try {
    const { response } = await identityRequest(
      request,
      "/api/v1/admin/enrollments/" + encodeURIComponent(id) + "/decision",
      "POST",
      { decision, reason },
      false,
      form.get("csrf") ?? "",
    );
    if (!response.ok)
      return fail(
        response.status,
        response.status === 422
          ? "Check the decision and reason."
          : explain(response.status),
      );
    return data(
      { error: null, message: "Decision recorded." },
      { headers: headers() },
    );
  } catch {
    return fail(503);
  }
}

function Application({
  record,
  csrf,
  busy,
}: {
  record: components["schemas"]["EnrollmentDto"];
  csrf: string;
  busy: boolean;
}) {
  const viewer = useViewer();
  const name = record.business_name || "Draft application";
  const status = record.status.replaceAll("_", " ");
  return (
    <section className="account-card application-card">
      <div>
        <div className="section-heading">
          <h2>{name}</h2>
          <span className="state-label" data-state={record.status}>
            {status}
          </span>
        </div>
        <p>
          {record.capability.replaceAll("_", " ")} ·{" "}
          <time dateTime={record.updated_at}>
            {localTime(record.updated_at)}
          </time>
        </p>
        <dl>
          <div>
            <dt>Applicant</dt>
            <dd>
              <Link
                className="text-link"
                to={"/admin/accounts/" + record.user_id}
              >
                {record.legal_name || "View account"} <Arrow />
              </Link>
            </dd>
          </div>
          {record.phone && (
            <div>
              <dt>Phone</dt>
              <dd>
                <bdi>{record.phone}</bdi>
              </dd>
            </div>
          )}
          {record.address && (
            <div>
              <dt>Address</dt>
              <dd>{record.address}</dd>
            </div>
          )}
        </dl>
        {record.history.length > 0 && (
          <details>
            <summary>Application history ({record.history.length})</summary>
            <ol>
              {record.history.map((event, i) => (
                <li key={i}>
                  <strong>{event.action.replaceAll("_", " ")}</strong> ·{" "}
                  <time dateTime={event.at}>{localTime(event.at)}</time>
                  {event.reason && <p>{event.reason}</p>}
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
      {record.status === "submitted" &&
        viewer?.admin &&
        (record.user_id === viewer.id ? (
          <p>Another administrator must review your application.</p>
        ) : (
          <Form method="post" className="account-form">
            <input type="hidden" name="intent" value="decision" />
            <input type="hidden" name="csrf" value={csrf} />
            <input type="hidden" name="id" value={record.id} />
            <label className="field">
              Decision
              <select name="decision" required defaultValue="">
                <option value="" disabled>
                  Choose a decision
                </option>
                <option value="approved">Approve</option>
                <option value="changes_requested">Request changes</option>
                <option value="rejected">Reject</option>
              </select>
            </label>
            <label className="field">
              Reason for this decision
              <textarea
                name="reason"
                rows={2}
                minLength={3}
                maxLength={1000}
                required
              />
            </label>
            <button disabled={busy}>Record decision</button>
          </Form>
        ))}
    </section>
  );
}

export default function AdminApplications() {
  const page = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const busy = useNavigation().state !== "idle";
  return (
    <main id="main" tabIndex={-1}>
      <div className="page-heading">
        <div>
          <h1>Provider applications</h1>
          <p>Review eligibility for stays, vehicles and guided tours.</p>
        </div>
        <Link className="text-link" to="/admin/overview">
          <Arrow back /> Overview
        </Link>
      </div>
      {result && (
        <p
          className={result.error ? "notice" : "notice success"}
          ref={feedback}
          role={result.error ? "alert" : "status"}
          tabIndex={-1}
        >
          {result.error ?? result.message}
        </p>
      )}
      {"code" in page ? (
        <div className="notice" role="alert">
          {page.error}{" "}
          {page.code === 401 ? (
            <Link className="underline" to="/login">
              Sign in
            </Link>
          ) : (
            page.code === 422 && (
              <Link className="underline" to="/admin">
                Reset filters
              </Link>
            )
          )}
        </div>
      ) : (
        <>
          <Form key={page.status} className="filter-bar" method="get">
            <label className="field">
              Application status
              <select name="status" defaultValue={page.status}>
                {statuses.map(([key, title]) => (
                  <option value={key} key={key}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
            <button className="action" disabled={busy}>
              Apply filter
            </button>
            {page.hasPrevious && (
              <Link className="text-link" to={"?status=" + page.status}>
                Newest applications
              </Link>
            )}
          </Form>
          {page.rows.length === 0 ? (
            <div className="account-card">
              <h2>
                {page.status === "submitted" && !page.hasPrevious
                  ? "No applications awaiting a decision"
                  : "No applications on this page"}
              </h2>
              <Link className="text-link" to="?status=all">
                View all applications <Arrow />
              </Link>
            </div>
          ) : (
            <div className="application-list">
              {page.rows.map((row) => (
                <Application
                  key={row.id}
                  record={row}
                  csrf={page.csrf}
                  busy={busy}
                />
              ))}
            </div>
          )}
          {page.next && (
            <nav className="pagination" aria-label="Applications">
              <Link
                rel="next"
                to={
                  "?" +
                  new URLSearchParams({
                    status: page.status,
                    before: page.next,
                  })
                }
              >
                Older applications
              </Link>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
