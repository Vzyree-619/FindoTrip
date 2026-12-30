import { randomUUID } from "node:crypto";
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useLoaderData,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";
import type { components } from "../api/schema";

type Job = components["schemas"]["Job"];
const adminPath = "/admin/careers";
const isAdmin = (request: Request) =>
  new URL(request.url).pathname.toLowerCase().replace(/\/+$/, "") === adminPath;
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = ({ location }: { location: { pathname: string } }) =>
  location.pathname.startsWith("/admin/")
    ? [{ title: "Job postings · FindoTrip" }]
    : [
        { title: "Careers at FindoTrip" },
        {
          name: "description",
          content:
            "See open positions at FindoTrip and apply through each listing.",
        },
      ];

function errorMessage(status: number) {
  if (status === 401) return "Sign in to manage job postings.";
  if (status === 403) return "Administrator access is required.";
  if (status === 409)
    return "This posting changed. Refresh the page before saving again.";
  if (status === 422)
    return "Check the job fields, application link, and deadline.";
  return "Job postings are temporarily unavailable.";
}

export async function loader({ request }: LoaderFunctionArgs) {
  const admin = isAdmin(request);
  const query = new URL(request.url).searchParams;
  const page = query.get("page") ?? "1";
  const state = {
    admin,
    page: Number(page),
    csrf: csrfCookie(request),
    id: randomUUID(),
  };
  try {
    const endpoint = admin ? "/api/v1/admin/careers" : "/api/v1/careers";
    const { response, body } = await identityRequest(
      request,
      endpoint + "?" + new URLSearchParams({ page }),
      "GET",
      undefined,
      !admin,
    );
    if (response.ok)
      return data({
        ...state,
        jobs: (body as components["schemas"]["JobsResponse"]).data,
        error: null,
      });
    return data(
      { ...state, jobs: [], error: errorMessage(response.status) },
      { status: response.status },
    );
  } catch {
    return data(
      { ...state, jobs: [], error: errorMessage(503) },
      { status: 503 },
    );
  }
}

export async function action({ request }: ActionFunctionArgs) {
  if (!isAdmin(request) || request.headers.get("Origin") !== publicOrigin())
    return data({ error: errorMessage(403) }, { status: 403 });
  try {
    const form = await readIdentityForm(request);
    const payload = {
      id: form.get("id"),
      revision: Number(form.get("revision")),
      title: form.get("title"),
      location: form.get("location"),
      description: form.get("description"),
      application_url: form.get("application_url"),
      expires_on: form.get("expires_on"),
      status: form.get("status"),
    };
    const { response } = await identityRequest(
      request,
      "/api/v1/admin/careers",
      "POST",
      payload,
      false,
      form.get("csrf") ?? "",
    );
    if (response.ok)
      return redirect(adminPath + new URL(request.url).search, 303);
    return data(
      { error: errorMessage(response.status) },
      { status: response.status },
    );
  } catch {
    return data({ error: errorMessage(503) }, { status: 503 });
  }
}

function JobEditor({ id, csrf, job }: { id: string; csrf: string; job?: Job }) {
  return (
    <Form method="post" className="account-form">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="revision" value={job?.revision ?? 0} />
      <input type="hidden" name="csrf" value={csrf} />
      <label className="field">
        Job title
        <input
          name="title"
          defaultValue={job?.title}
          minLength={3}
          maxLength={120}
          required
        />
      </label>
      <label className="field">
        Location
        <input
          name="location"
          defaultValue={job?.location}
          minLength={2}
          maxLength={120}
          required
        />
      </label>
      <label className="field">
        Description
        <textarea
          name="description"
          defaultValue={job?.description}
          minLength={10}
          maxLength={3000}
          required
        />
      </label>
      <label className="field">
        Application URL
        <input
          name="application_url"
          type="url"
          defaultValue={job?.application_url}
          maxLength={500}
          placeholder="https://"
          required
        />
      </label>
      <label className="field">
        Closing date (Pakistan time)
        <input
          name="expires_on"
          type="date"
          defaultValue={job?.expires_on}
          required
        />
      </label>
      <button name="status" value="draft">
        Save draft
      </button>
      <button name="status" value="published">
        Publish posting
      </button>
      {job && (
        <button name="status" value="archived">
          Archive posting
        </button>
      )}
    </Form>
  );
}

export default function Careers() {
  const { admin, jobs, error, id, csrf, page } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-6 px-6 py-10"
    >
      <h1 className="text-3xl font-semibold">
        {admin ? "Manage job postings" : "Careers at FindoTrip"}
      </h1>
      {(error ?? result?.error) && (
        <p className="notice" role="alert">
          {error ?? result?.error}
        </p>
      )}
      {!error && (
        <>
          {admin && (
            <details className="account-card">
              <summary>Create a job posting</summary>
              <JobEditor id={id} csrf={csrf} />
            </details>
          )}
          {jobs.length === 0 && (
            <p>
              {admin || page > 1
                ? "No postings on this page."
                : "There are no open positions right now."}
            </p>
          )}
          {jobs.map((job) => (
            <article key={job.id} className="account-card space-y-3">
              <h2 className="text-xl font-semibold">{job.title}</h2>
              <p>
                {job.location} · Closes{" "}
                <time dateTime={job.expires_on}>{job.expires_on}</time>{" "}
                (Pakistan time)
              </p>
              <p className="whitespace-pre-wrap break-words">
                {job.description}
              </p>
              {admin ? (
                <>
                  <p className="capitalize">{job.status}</p>
                  {job.status !== "archived" && (
                    <details>
                      <summary>Edit posting</summary>
                      <JobEditor
                        key={job.revision}
                        id={job.id}
                        csrf={csrf}
                        job={job}
                      />
                    </details>
                  )}
                </>
              ) : (
                <a
                  className="underline"
                  href={job.application_url}
                  rel="noreferrer"
                >
                  Apply for {job.title}
                </a>
              )}
            </article>
          ))}
          <nav aria-label="Job pages" className="flex gap-4">
            {page > 1 && (
              <Link className="underline" to={"?page=" + (page - 1)}>
                Previous page
              </Link>
            )}
            {jobs.length === 20 && page < 10000 && (
              <Link className="underline" to={"?page=" + (page + 1)}>
                Next page
              </Link>
            )}
          </nav>
        </>
      )}
    </main>
  );
}
