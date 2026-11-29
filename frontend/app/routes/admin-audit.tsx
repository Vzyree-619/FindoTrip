import { AdminNavigation } from "../lib/admin-navigation";
import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { ApiResponseError } from "../lib/api-client";
import { auditFilters, readAuditPage } from "../lib/admin-audit.server";

export const headers = () => ({ "Cache-Control": "no-store" });
export async function loader({ request }: LoaderFunctionArgs) {
  const filters = auditFilters(request);
  const exportUrl = `/admin/audit/export?${filters}`;
  const category = filters.get("category") ?? "";
  const subject = filters.get("subject") ?? "";
  try {
    const page = await readAuditPage(request, filters);
    const older = page.next_before;
    if (older) filters.set("before", older);
    return data({
      category,
      subject,
      page,
      exportUrl,
      older: older ? `?${filters}` : null,
      error: null,
    });
  } catch (error) {
    const status = error instanceof ApiResponseError ? error.status : 503;
    const message =
      status === 401
        ? "Sign in to view audit history."
        : status === 403
          ? "Administrator access is required."
          : status === 422
            ? "Check the audit filters."
            : "Audit history is temporarily unavailable.";
    return data(
      {
        category,
        subject,
        page: null,
        exportUrl: null,
        older: null,
        error: message,
      },
      { status },
    );
  }
}

export default function AdminAudit() {
  const { category, subject, page, exportUrl, older, error } =
    useLoaderData<typeof loader>();
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-5xl space-y-5 px-6 py-8"
    >
      {page && <AdminNavigation />}
      <h1 className="text-3xl font-semibold">Audit history</h1>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {page && (
        <>
          <Form method="get" className="account-card account-form">
            <label className="field">
              Category
              <select name="category" defaultValue={category}>
                <option value="">All categories</option>
                <option value="account">Accounts</option>
                <option value="listing">Listings</option>
                <option value="settings">Platform settings</option>
                <option value="inquiry">Inquiries</option>
                <option value="moderation">Moderation</option>
              </select>
            </label>
            <label className="field">
              Subject ID
              <input name="subject" maxLength={120} defaultValue={subject} />
            </label>
            <button>Filter history</button>
          </Form>
          {exportUrl && page.events.length > 0 && (
            <a className="underline" href={exportUrl}>
              Export this page as CSV
            </a>
          )}
          {page.events.length === 0 ? (
            <p>No matching events.</p>
          ) : (
            <ul className="space-y-3">
              {page.events.map((event) => (
                <li key={event.id} className="account-card break-words">
                  <strong className="capitalize">
                    {event.inquiry_status === "closed"
                      ? "Inquiry closed"
                      : event.inquiry_status === "new"
                        ? "Inquiry reopened"
                        : event.action.replaceAll("_", " ")}
                  </strong>
                  <p>
                    <time dateTime={event.created_at}>{event.created_at}</time>
                  </p>
                  <p>Subject {event.subject_id}</p>
                  {event.actor_id && (
                    <Link
                      className="underline"
                      to={`/admin/accounts/${encodeURIComponent(event.actor_id)}`}
                    >
                      Actor {event.actor_display_name ?? event.actor_id}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
          {older && (
            <Link className="underline" to={older}>
              Older events
            </Link>
          )}
        </>
      )}
    </main>
  );
}
