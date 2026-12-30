import { randomUUID } from "node:crypto";
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";
import type { components } from "../api/schema";

const staffPath = "/admin/inquiries";
const staffApi = "/api/v1/admin/inquiries";
const categories = {
  contact: "General question",
  feedback: "Feedback",
  partnership: "Partnership",
  issue: "Report a site issue",
};

function queueQuery(status: string, category: string, page: string) {
  const query = new URLSearchParams({ status, page });
  if (category) query.set("category", category);
  return "?" + query;
}

const isStaff = (request: Request) =>
  new URL(request.url).pathname.toLowerCase().replace(/\/+$/, "") === staffPath;

import { useFeedbackFocus } from "../lib/feedback-focus";

export const headers = () => ({ "Cache-Control": "private, no-store" });
export const meta = ({ location }: { location: { pathname: string } }) =>
  location.pathname.startsWith("/admin/")
    ? [{ title: "Inquiry queue · FindoTrip" }]
    : [
        { title: "Contact FindoTrip" },
        {
          name: "description",
          content:
            "Contact FindoTrip about a trip, partnership or site issue, or send feedback to our team.",
        },
      ];

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = isStaff(request);
  const query = new URL(request.url).searchParams;
  const status = query.get("status") ?? "new";
  const page = query.get("page") ?? "1";
  const requestedCategory = query.get("category") ?? "";
  const category = staff
    ? requestedCategory
    : Object.hasOwn(categories, requestedCategory)
      ? requestedCategory
      : "contact";
  const base = {
    staff,
    category,
    status,
    page: Number(page),
    id: randomUUID(),
    csrf: csrfCookie(request),
    records: [] as components["schemas"]["Inquiry"][],
    hasMore: false,
    error: null as string | null,
  };
  if (!staff) return data(base);
  try {
    const result = await identityRequest(
      request,
      staffApi + queueQuery(status, category, page),
    );
    if (result.response.ok) {
      const queue = result.body as components["schemas"]["InquiryQueue"];
      return data({ ...base, records: queue.data, hasMore: queue.has_more });
    }
    const code = result.response.status;
    return data(
      {
        ...base,
        error:
          code === 401 || code === 403
            ? "Sign in as an administrator to view inquiries."
            : code === 422
              ? "The inquiry filters are invalid."
              : "The inquiry queue could not be loaded.",
      },
      { status: code },
    );
  } catch {
    return data(
      { ...base, error: "The inquiry queue could not be loaded." },
      { status: 503 },
    );
  }
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data(
      { error: "The request could not be verified.", receipt: null },
      { status: 403 },
    );
  try {
    const form = await readIdentityForm(request);
    const id = form.get("id") ?? "";
    const staff = isStaff(request);
    const result = staff
      ? await identityRequest(
          request,
          staffApi + "/" + encodeURIComponent(id),
          "POST",
          { status: form.get("status") },
          false,
          form.get("csrf") ?? "",
        )
      : await identityRequest(
          request,
          "/api/v1/inquiries",
          "POST",
          {
            id,
            category: form.get("category"),
            email: form.get("email"),
            message: form.get("message"),
          },
          true,
        );
    if (result.response.ok) {
      if (staff) return redirect(staffPath + new URL(request.url).search, 303);
      return data({
        error: null,
        receipt: (
          result.body as components["schemas"]["InquiryReceiptResponse"]
        ).data.id,
      });
    }
    const code = result.response.status;
    const error =
      code === 429
        ? "Too many inquiries. Try again later."
        : code === 422
          ? "Check your email address, category, and message."
          : code === 409
            ? "Reload the form to start a new inquiry."
            : "The inquiry could not be saved.";
    return data({ error, receipt: null }, { status: code });
  } catch {
    return data(
      { error: "The inquiry could not be saved.", receipt: null },
      { status: 503 },
    );
  }
}

export default function Inquiries() {
  const { staff, category, status, page, id, csrf, records, hasMore, error } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLDivElement>(result);
  const busy = useNavigation().state === "submitting";
  const problem = error ?? result?.error;
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-6 px-6 py-10"
    >
      <h1 className="text-3xl font-semibold">
        {staff ? "Inquiry queue" : "Contact FindoTrip"}
      </h1>
      {problem && (
        <div ref={feedback} tabIndex={-1} className="notice" role="alert">
          {problem}
        </div>
      )}
      {staff ? (
        !error && (
          <>
            <nav aria-label="Inquiry status" className="flex gap-4">
              <Link
                className="underline"
                aria-current={status === "new" ? "page" : undefined}
                to={queueQuery("new", category, "1")}
              >
                New
              </Link>
              <Link
                className="underline"
                aria-current={status === "closed" ? "page" : undefined}
                to={queueQuery("closed", category, "1")}
              >
                Closed
              </Link>
            </nav>
            <Form method="get" action={staffPath} className="account-form">
              <input type="hidden" name="status" value={status} />
              <label className="field">
                Category
                <select key={category} name="category" defaultValue={category}>
                  <option value="">All categories</option>
                  {Object.entries(categories).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button>Filter inquiries</button>
            </Form>
            {records.length === 0 && <p>No inquiries on this page.</p>}
            {records.map((record) => (
              <article
                key={record.id}
                className="account-card space-y-3 break-words"
              >
                <h2 className="capitalize font-semibold">{record.category}</h2>
                <p>
                  {record.email} ·{" "}
                  <time dateTime={record.created_at}>
                    {record.created_at.slice(0, 16).replace("T", " ")} UTC
                  </time>
                </p>
                <p className="whitespace-pre-wrap">{record.message}</p>
                <Link
                  className="underline"
                  to={`/admin/audit?category=inquiry&subject=${encodeURIComponent(record.id)}`}
                  aria-label={`Audit history for inquiry ${record.id}`}
                >
                  Audit history
                </Link>
                <Form method="post" className="account-form">
                  <input type="hidden" name="csrf" value={csrf} />
                  <input type="hidden" name="id" value={record.id} />
                  <button
                    disabled={busy}
                    name="status"
                    value={record.status === "new" ? "closed" : "new"}
                  >
                    {record.status === "new"
                      ? "Close inquiry"
                      : "Reopen inquiry"}
                  </button>
                </Form>
              </article>
            ))}
            <nav aria-label="Inquiry pages" className="flex gap-4">
              {page > 1 && (
                <Link
                  className="underline"
                  to={queueQuery(status, category, String(page - 1))}
                >
                  Previous page
                </Link>
              )}
              {hasMore && (
                <Link
                  className="underline"
                  to={queueQuery(status, category, String(page + 1))}
                >
                  Next page
                </Link>
              )}
            </nav>
          </>
        )
      ) : result?.receipt ? (
        <div
          ref={feedback}
          tabIndex={-1}
          className="account-card"
          role="status"
        >
          Your inquiry was saved for staff review. Reference {result.receipt}.
        </div>
      ) : (
        <>
          <p>
            Use this form for general questions, feedback, partnership requests,
            or site issues. For an active booking,{" "}
            <Link className="underline" to="/tickets">
              open a support ticket
            </Link>
            .
          </p>
          <p>For immediate danger, contact local emergency services.</p>
          <Form method="post" className="account-card account-form">
            <input type="hidden" name="id" value={id} />
            <label className="field">
              Category
              <select key={category} name="category" defaultValue={category}>
                {Object.entries(categories).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Email
              <input name="email" type="email" maxLength={254} required />
            </label>
            <label className="field">
              Message
              <textarea
                name="message"
                minLength={10}
                maxLength={3000}
                required
              />
            </label>
            <button disabled={busy}>Submit inquiry</button>
          </Form>
        </>
      )}
    </main>
  );
}
