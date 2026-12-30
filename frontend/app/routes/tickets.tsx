import { useState } from "react";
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
import { Arrow } from "../components/brand";
import { serverClient } from "../lib/client.server";
import { localTime } from "../lib/local-time";
import type { components } from "../api/schema";
import { ApiResponseError, createApiClient } from "../lib/api-client";
import { useFeedbackFocus } from "../lib/feedback-focus";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type S = components["schemas"];
const firstResponseLabels: Record<string, string> = {
  not_applicable: "No policy applied",
  met: "Responded on time",
  late: "Responded after the deadline",
  resolved_without_reply: "Resolved without a public staff reply",
  overdue: "Overdue",
  pending: "Awaiting a public staff reply",
};

export const headers = () => ({ "Cache-Control": "no-store" });
const statuses = ["open", "waiting", "resolved"];
const priorities = ["normal", "high", "urgent"];
const categories = ["booking", "billing", "account", "listing", "other"];

function failure(status: number) {
  return (
    (
      {
        401: "Sign in to use support tickets.",
        403: "Your account cannot perform this action.",
        404: "This ticket or linked booking is unavailable.",
        409: "The ticket changed. Refresh before retrying.",
        422: "Check the fields and try again.",
      } as Record<number, string>
    )[status] ?? "The ticket service is unavailable."
  );
}
const staffPath = (request: Request) =>
  new URL(request.url).pathname.toLowerCase().startsWith("/staff/tickets");
const webBase = (staff: boolean) => (staff ? "/staff/tickets" : "/tickets");

export async function loader({ request, params }: LoaderFunctionArgs) {
  const q = new URL(request.url).searchParams;
  const staff = staffPath(request);
  const base = {
    staff,
    paged: q.has("before"),
    extrasUnavailable: false,
    csrf: csrfCookie(request),
    state: q.get("state") ?? "",
    priority: q.get("priority") ?? "",
    category: q.get("category") ?? "",
    assignment: staff ? (q.get("assignment") ?? "") : "",
    booking: q.get("booking") ?? "",
    listing: q.get("listing") ?? "",
    enrollment: q.get("enrollment") ?? "",
    templates: [] as S["ReplyTemplate"][],
    detail: null as S["TicketDetail"] | null,
    privateTicket: null as S["StaffTicket"] | null,
    list: [] as S["TicketSummary"][],
    actor: null as string | null,
    error: null as string | null,
    signIn: false,
  };
  const client = serverClient(request);
  try {
    if (!staff) {
      if (params.id) base.detail = (await client.ticket(params.id)).data;
      else base.list = (await client.tickets(q.toString())).data;
    } else {
      // A template or account lookup outage must not hide the queue or conversation.
      const [tickets, templates, me] = await Promise.all([
        params.id
          ? client.staffTicket(params.id)
          : client.staffTickets(q.toString()),
        client.supportTemplates().catch(() => null),
        params.id ? client.me().catch(() => null) : null,
      ]);
      base.templates = templates?.data ?? [];
      base.extrasUnavailable = !templates || (!!params.id && !me);
      if (Array.isArray(tickets.data)) base.list = tickets.data;
      else {
        base.privateTicket = tickets.data;
        base.detail = tickets.data.detail;
        base.actor = me?.data.id ?? null;
      }
    }
    return data(base, { headers: headers() });
  } catch (error) {
    const status =
      error instanceof ApiResponseError && error.status >= 400
        ? error.status
        : 503;
    return data(
      { ...base, error: failure(status), signIn: status === 401 },
      { status, headers: headers() },
    );
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  const staff = staffPath(request);
  try {
    const f = await readIdentityForm(request, 42000);
    const intent = f.get("intent");
    const attachment_id = f.get("attachment") || null;
    let path = "/api/v1" + webBase(staff);
    let input: unknown;
    if (staff && intent === "template_save") {
      path = "/api/v1/staff/support-templates";
      input = {
        id: f.get("template") || null,
        name: f.get("name"),
        body: f.get("body"),
        active: f.has("active"),
      };
    } else if (!params.id && !staff && intent === "create") {
      input = {
        booking_id: f.get("booking")?.trim() || null,
        listing_id: f.get("listing")?.trim() || null,
        enrollment_id: f.get("enrollment")?.trim() || null,
        category: f.get("category"),
        subject: f.get("subject"),
        body: f.get("body"),
        attachment_id,
      };
    } else if (params.id) {
      path += `/${encodeURIComponent(params.id)}`;
      if (intent === "note" && staff) {
        path += "/notes";
        input = { body: f.get("body") };
      } else {
        input =
          intent === "template_reply"
            ? {
                action: intent,
                template_id: f.get("template"),
                expected_body: f.get("template_body"),
              }
            : intent === "request_document"
              ? { action: intent, prompt: f.get("body") }
              : intent === "submit_document"
                ? {
                    action: intent,
                    request_id: f.get("request"),
                    media_id: f.get("file"),
                  }
                : intent === "review_document"
                  ? {
                      action: intent,
                      request_id: f.get("request"),
                      accept: f.get("decision") === "accept",
                      reason: f.get("body"),
                    }
                  : intent === "reply"
                    ? { action: intent, body: f.get("body"), attachment_id }
                    : intent === "resolve"
                      ? { action: intent, resolution: f.get("body") }
                      : intent === "assign"
                        ? {
                            action: intent,
                            assignee_id: f.get("assignee") || null,
                          }
                        : intent === "prioritize"
                          ? { action: intent, priority: f.get("priority") }
                          : intent === "rate"
                            ? { action: intent, score: Number(f.get("score")) }
                            : intent === "wait" || intent === "reopen"
                              ? { action: intent }
                              : null;
      }
    }
    if (!input) return data({ error: failure(422) }, { status: 422 });
    const r = await identityRequest(
      request,
      path,
      "POST",
      input,
      false,
      f.get("csrf") ?? "",
    );
    if (!r.response.ok)
      return data(
        { error: failure(r.response.status) },
        { status: r.response.status },
      );
    if (intent === "template_save")
      return redirect(new URL(request.url).pathname, 303);
    const id = params.id ?? (r.body as S["TicketResponse"]).data.ticket.id;
    return redirect(`${webBase(staff)}/${encodeURIComponent(id)}`, 303);
  } catch {
    return data({ error: failure(503) }, { status: 503 });
  }
}

function TicketTextForm({
  intent,
  csrf,
  booking,
  listing,
  enrollment,
  children,
}: {
  intent: "create" | "reply";
  csrf: string;
  booking?: string;
  listing?: string;
  enrollment?: string;
  children?: React.ReactNode;
}) {
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useNavigation().state !== "idle";
  async function upload(file: File) {
    setError("");
    if (
      file.size < 1 ||
      file.size > 5242880 ||
      !["image/jpeg", "image/png"].includes(file.type)
    ) {
      setError("Choose a JPEG or PNG under 5 MB.");
      return;
    }
    setBusy(true);
    try {
      const api = createApiClient({
        origin: window.location.origin,
        csrfToken: () => csrf,
      });
      const upload = await api.initiateUpload({
        purpose: "ticket_photo",
        content_type: file.type,
        size: file.size,
      });
      await api.uploadBytes(
        upload.data.id,
        new Uint8Array(await file.arrayBuffer()),
      );
      await api.completeUpload(upload.data.id);
      setPhoto(upload.data.id);
    } catch {
      setError("The photo could not upload. Try again while connected.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Form method="post" className="account-form">
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="attachment" value={photo} />
      {intent === "create" && (
        <>
          <label className="field">
            Subject
            <input name="subject" required minLength={3} maxLength={120} />
          </label>
          <label className="field">
            Category
            <select name="category">
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Booking reference (optional)
            <input name="booking" defaultValue={booking ?? ""} />
          </label>
          <details open={!!listing || !!enrollment}>
            <summary>Link a listing or enrollment review</summary>
            <label className="field">
              Listing ID
              <input name="listing" defaultValue={listing} />
            </label>
            <label className="field">
              Enrollment ID
              <input name="enrollment" defaultValue={enrollment} />
            </label>
          </details>
        </>
      )}
      <label className="field">
        {intent === "create" ? "How can we help?" : "Reply"}
        <textarea name="body" required maxLength={3000} />
      </label>
      <label className="field">
        Attach a private photo
        <input
          type="file"
          accept="image/jpeg,image/png"
          disabled={busy}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) void upload(file);
            e.currentTarget.value = "";
          }}
        />
      </label>
      {photo && (
        <div>
          <img
            className="h-24 rounded"
            alt="Ticket photo preview"
            src={`/api/v1/media/${photo}?variant=thumbnail`}
          />
          <button type="button" onClick={() => setPhoto("")}>
            Remove photo
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {busy && <p role="status">Uploading photo…</p>}
      {children}
      <button disabled={busy || submitting} name="intent" value={intent}>
        {intent === "create" ? "Open ticket" : "Send public reply"}
      </button>
    </Form>
  );
}

function DocumentSubmission({
  requestId,
  csrf,
}: {
  requestId: string;
  csrf: string;
}) {
  const [file, setFile] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function upload(pdf: File) {
    setFile("");
    setProblem("");
    if (pdf.type !== "application/pdf" || pdf.size < 1 || pdf.size > 5242880) {
      setProblem("Choose a PDF up to 5 MB.");
      return;
    }
    setBusy(true);
    try {
      const api = createApiClient({
        origin: window.location.origin,
        csrfToken: () => csrf,
      });
      const created = await api.initiateUpload({
        purpose: "ticket_document",
        size: pdf.size,
        content_type: "application/pdf",
      });
      await api.uploadBytes(
        created.data.id,
        new Uint8Array(await pdf.arrayBuffer()),
      );
      await api.completeUpload(created.data.id);
      setFile(created.data.id);
    } catch {
      setProblem("The PDF could not upload. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Form method="post" className="account-form">
      <input name="csrf" value={csrf} type="hidden" />
      <input name="request" value={requestId} type="hidden" />
      <input name="file" value={file} type="hidden" />
      <label className="field">
        Requested PDF
        <input
          type="file"
          accept="application/pdf"
          disabled={busy}
          onChange={(e) => {
            const selected = e.currentTarget.files?.[0];
            if (selected) void upload(selected);
          }}
        />
      </label>
      {problem && <p role="alert">{problem}</p>}
      {busy && <p role="status">Uploading PDF…</p>}
      <button name="intent" value="submit_document" disabled={busy || !file}>
        Submit uploaded PDF
      </button>
    </Form>
  );
}

function TemplateEditor({
  item,
  csrf,
}: {
  item?: S["ReplyTemplate"];
  csrf: string;
}) {
  return (
    <Form method="post" className="account-form">
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="template" value={item?.id ?? ""} />
      <label className="field">
        Template name
        <input
          name="name"
          minLength={3}
          maxLength={100}
          required
          defaultValue={item?.name}
        />
      </label>
      <label className="field">
        Public reply text
        <textarea
          name="body"
          maxLength={3000}
          required
          defaultValue={item?.body}
        />
      </label>
      <label>
        <input
          type="checkbox"
          name="active"
          defaultChecked={item?.active ?? true}
        />{" "}
        Available to staff
      </label>
      <button name="intent" value="template_save">
        {item ? "Save template" : "Create template"}
      </button>
    </Form>
  );
}

export default function Tickets() {
  const {
    staff,
    paged,
    extrasUnavailable,
    csrf,
    list,
    state,
    priority,
    category,
    assignment,
    booking,
    listing,
    enrollment,
    templates,
    detail,
    privateTicket,
    actor,
    error,
    signIn,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const path = webBase(staff);
  const token = <input type="hidden" name="csrf" value={csrf} />;
  return (
    <main id="main" tabIndex={-1} className="support-desk space-y-5">
      {detail && (
        <Link className="back-link" to={path}>
          Back to tickets
        </Link>
      )}
      <div className="page-heading">
        <div>
          <h1>
            {detail?.ticket.subject ??
              (staff ? "Support workspace" : "Support tickets")}
          </h1>
          {!detail && !error && (
            <p>
              {staff
                ? "Newest updates first. Filter by assignment to find requests that need an owner."
                : "Keep track of conversations with the support team."}
            </p>
          )}
        </div>
        {!detail && !error && (
          <a className="text-link" href={staff ? "#templates" : "#requests"}>
            {staff ? "Reply templates" : "Your requests"} <Arrow />
          </a>
        )}
      </div>
      {extrasUnavailable && (
        <p role="status" className="notice">
          Some staff tools could not load. Refresh to retry.
        </p>
      )}
      {(error ?? result?.error) && (
        <p ref={feedback} tabIndex={-1} role="alert" className="notice">
          {error ?? result?.error}
        </p>
      )}
      {signIn && (
        <Link className="underline" to="/login">
          Sign in
        </Link>
      )}
      {!error && !detail && (
        <>
          {!staff && (
            <section className="account-card">
              <h2>Open a ticket</h2>
              <TicketTextForm
                key={booking}
                intent="create"
                csrf={csrf}
                booking={booking}
                listing={listing}
                enrollment={enrollment}
              />
            </section>
          )}
          <section className="account-card" id="requests">
            <div className="section-heading">
              <h2>{staff ? "Ticket queue" : "Your requests"}</h2>
              {(state || priority || category || assignment || paged) && (
                <Link to={path} className="text-link">
                  Clear filters
                </Link>
              )}
            </div>
            <Form
              method="get"
              className="account-form filter-bar"
              key={[state, priority, category, assignment].join("/")}
            >
              <label className="field">
                Status
                <select name="state" defaultValue={state}>
                  <option value="">All statuses</option>
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Priority
                <select name="priority" defaultValue={priority}>
                  <option value="">All priorities</option>
                  {priorities.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Category
                <select name="category" defaultValue={category}>
                  <option value="">All categories</option>
                  {categories.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              {staff && (
                <label className="field">
                  Assignment
                  <select name="assignment" defaultValue={assignment}>
                    <option value="">All assignments</option>
                    <option value="mine">Assigned to me</option>
                    <option value="unassigned">Unassigned</option>
                  </select>
                </label>
              )}
              <button>Filter tickets</button>
            </Form>
            {list.length === 0 ? (
              <p>No matching tickets.</p>
            ) : (
              <ul className="ticket-rows">
                {list.map((t) => (
                  <li key={t.id}>
                    <Link to={`${path}/${t.id}`}>
                      <span className="row-title">
                        <strong>{t.subject}</strong>
                        <small>
                          {t.category}
                          {t.booking_id ? " · Linked booking" : ""}
                        </small>
                      </span>
                      <span
                        className="ticket-priority"
                        data-priority={t.priority}
                      >
                        {t.priority} priority
                      </span>
                      <span className="state-label" data-state={t.state}>
                        {t.state}
                      </span>
                      <time dateTime={t.updated_at}>
                        {localTime(t.updated_at)}
                      </time>
                      <Arrow />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {list.length === 50 && (
              <Link
                className="underline"
                to={`?${new URLSearchParams({ state, priority, category, ...(staff ? { assignment } : {}), before: list.at(-1)!.id })}`}
              >
                Older tickets
              </Link>
            )}
          </section>
          {staff && (
            <section className="account-card ticket-templates" id="templates">
              <h2>Reply templates</h2>
              <details>
                <summary>New template</summary>
                <TemplateEditor csrf={csrf} />
              </details>
              {templates.map((t) => (
                <details key={t.id}>
                  <summary>
                    {t.name}
                    {!t.active ? " (archived)" : ""}
                  </summary>
                  <TemplateEditor item={t} csrf={csrf} />
                </details>
              ))}
            </section>
          )}
        </>
      )}
      {detail && (
        <>
          <section className="account-card space-y-3">
            <p>
              {detail.ticket.category} · {detail.ticket.state} ·{" "}
              {detail.ticket.priority} priority
            </p>
            {detail.ticket.booking_id && (
              <Link
                className="underline"
                to={`/bookings/${detail.ticket.booking_id}`}
              >
                Linked booking
              </Link>
            )}
            {detail.approval && (
              <p>
                {detail.approval.kind === "listing"
                  ? "Listing"
                  : "Provider enrollment"}{" "}
                · {detail.approval.label} ·{" "}
                {detail.approval.status.replaceAll("_", " ")}
                {detail.approval.revision != null
                  ? ` · Revision ${detail.approval.revision}`
                  : ""}
              </p>
            )}
            <h2>Public conversation</h2>
            <ol className="space-y-3">
              {detail.messages.map((m, i) => (
                <li key={i} className="rounded border p-3">
                  <p>
                    <strong>{m.staff ? "Support" : "Requester"}</strong> ·{" "}
                    <time dateTime={m.created_at}>
                      {localTime(m.created_at)}
                    </time>
                  </p>
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  {m.attachment_id && (
                    <a href={`/api/v1/media/${m.attachment_id}`}>
                      <img
                        className="max-h-48 rounded"
                        alt="Ticket photo"
                        src={`/api/v1/media/${m.attachment_id}?variant=thumbnail`}
                      />
                    </a>
                  )}
                </li>
              ))}
            </ol>
            {detail.resolution && <p>Resolution: {detail.resolution}</p>}
            {detail.ticket.state !== "resolved" && (
              <TicketTextForm
                key={detail.ticket.updated_at}
                intent="reply"
                csrf={csrf}
              />
            )}
            {detail.ticket.state === "resolved" && (
              <Form method="post" className="account-form">
                {token}
                <button name="intent" value="reopen">
                  Reopen ticket
                </button>
              </Form>
            )}
            {!staff &&
              detail.ticket.state === "resolved" &&
              detail.ticket.satisfaction == null && (
                <Form method="post" className="account-form">
                  {token}
                  <label className="field">
                    Satisfaction
                    <select name="score">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} of 5
                        </option>
                      ))}
                    </select>
                  </label>
                  <button name="intent" value="rate">
                    Submit rating
                  </button>
                </Form>
              )}
            {detail.ticket.satisfaction != null && (
              <p>Satisfaction {detail.ticket.satisfaction}/5</p>
            )}
          </section>
          {(detail.documents.length > 0 ||
            (staff && detail.ticket.state !== "resolved")) && (
            <section className="account-card space-y-3">
              <h2>Requested documents</h2>
              {staff && detail.ticket.state !== "resolved" && (
                <Form method="post" className="account-form">
                  {token}
                  <label className="field">
                    What PDF is needed?
                    <textarea
                      name="body"
                      required
                      minLength={3}
                      maxLength={1000}
                    />
                  </label>
                  <button name="intent" value="request_document">
                    Request PDF
                  </button>
                </Form>
              )}
              {detail.documents.map((doc) => (
                <article className="rounded border p-3" key={doc.id}>
                  <p>
                    {doc.prompt} · {doc.state}
                  </p>
                  {doc.file_id && (
                    <a
                      className="underline"
                      href={`/api/v1/media/${doc.file_id}`}
                    >
                      Download PDF
                    </a>
                  )}
                  {doc.review_reason && <p>{doc.review_reason}</p>}
                  {!staff &&
                    doc.state === "requested" &&
                    detail.ticket.state !== "resolved" && (
                      <DocumentSubmission requestId={doc.id} csrf={csrf} />
                    )}
                  {staff &&
                    doc.state === "submitted" &&
                    detail.ticket.state !== "resolved" && (
                      <Form method="post" className="account-form">
                        {token}
                        <input type="hidden" name="request" value={doc.id} />
                        <label className="field">
                          Decision
                          <select name="decision">
                            <option value="accept">Accept</option>
                            <option value="reject">Reject</option>
                          </select>
                        </label>
                        <label className="field">
                          Reason
                          <textarea
                            name="body"
                            required
                            minLength={3}
                            maxLength={1000}
                          />
                        </label>
                        <button name="intent" value="review_document">
                          Save document review
                        </button>
                      </Form>
                    )}
                </article>
              ))}
            </section>
          )}
          {privateTicket && (
            <>
              <section className="account-card space-y-3">
                <h2>Staff actions</h2>
                {detail.ticket.state !== "resolved" &&
                  templates
                    .filter((t) => t.active)
                    .map((t) => (
                      <details key={t.id}>
                        <summary>Use {t.name}</summary>
                        <p className="whitespace-pre-wrap">{t.body}</p>
                        <Form method="post" className="account-form">
                          {token}
                          <input type="hidden" name="template" value={t.id} />
                          <input
                            type="hidden"
                            name="template_body"
                            value={t.body}
                          />
                          <button name="intent" value="template_reply">
                            Send this public reply
                          </button>
                        </Form>
                      </details>
                    ))}

                <h3>First-response SLA</h3>
                <p>
                  {firstResponseLabels[privateTicket.first_response_status] ??
                    "Status unavailable"}
                </p>
                {privateTicket.first_response_due_at && (
                  <p>
                    Deadline{" "}
                    <time dateTime={privateTicket.first_response_due_at}>
                      {localTime(privateTicket.first_response_due_at)}
                    </time>{" "}
                    · Policy {privateTicket.sla_policy_version}
                  </p>
                )}
                {privateTicket.first_staff_response_at && (
                  <p>
                    First public staff reply{" "}
                    <time dateTime={privateTicket.first_staff_response_at}>
                      {localTime(privateTicket.first_staff_response_at)}
                    </time>
                  </p>
                )}
                {privateTicket.sla_escalation && (
                  <p>
                    Automatically escalated to high{" "}
                    <time dateTime={privateTicket.sla_escalation.executed_at}>
                      {localTime(privateTicket.sla_escalation.executed_at)}
                    </time>{" "}
                    · Rule {privateTicket.sla_escalation.rule_version}
                  </p>
                )}
                <p>Assigned to {privateTicket.assignee_id ?? "nobody"}</p>
                {actor && (
                  <Form method="post" className="account-form">
                    {token}
                    <input
                      type="hidden"
                      name="assignee"
                      value={privateTicket.assignee_id === actor ? "" : actor}
                    />
                    <button name="intent" value="assign">
                      {privateTicket.assignee_id === actor
                        ? "Unassign"
                        : "Assign to me"}
                    </button>
                  </Form>
                )}
                <Form method="post" className="account-form">
                  {token}
                  <label className="field">
                    Priority
                    <select
                      name="priority"
                      defaultValue={detail.ticket.priority}
                    >
                      {priorities.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button name="intent" value="prioritize">
                    Update priority
                  </button>
                </Form>
                {detail.ticket.state === "open" && (
                  <Form method="post" className="account-form">
                    {token}
                    <button name="intent" value="wait">
                      Await requester
                    </button>
                  </Form>
                )}
                {detail.ticket.state !== "resolved" && (
                  <Form method="post" className="account-form">
                    {token}
                    <label className="field">
                      Resolution shown to requester
                      <textarea
                        name="body"
                        required
                        minLength={3}
                        maxLength={2000}
                      />
                    </label>
                    <button name="intent" value="resolve">
                      Resolve ticket
                    </button>
                  </Form>
                )}
              </section>
              <section className="account-card space-y-3">
                <h2>Internal notes</h2>
                {privateTicket.notes.length === 0 && (
                  <p>No internal notes yet.</p>
                )}
                <ol className="space-y-2">
                  {privateTicket.notes.map((n, i) => (
                    <li key={i} className="whitespace-pre-wrap break-words">
                      <time dateTime={n.created_at}>
                        {localTime(n.created_at)}
                      </time>
                      <p>{n.body}</p>
                    </li>
                  ))}
                </ol>
                <Form method="post" className="account-form">
                  {token}
                  <label className="field">
                    Private staff note
                    <textarea name="body" required maxLength={3000} />
                  </label>
                  <button name="intent" value="note">
                    Save internal note
                  </button>
                </Form>
              </section>
              <section className="account-card">
                <h2>Staff history</h2>
                <ol>
                  {privateTicket.events.map((e, i) => (
                    <li key={i}>
                      {e.action.replaceAll("_", " ")} ·{" "}
                      <time dateTime={e.created_at}>
                        {localTime(e.created_at)}
                      </time>{" "}
                      · {e.actor_id}
                      {e.detail ? ` · ${e.detail}` : ""}
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
