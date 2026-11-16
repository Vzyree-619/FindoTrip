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
import type { components } from "../api/schema";
import { createApiClient } from "../lib/api-client";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type S = components["schemas"];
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
  new URL(request.url).pathname.startsWith("/staff/tickets");
const webBase = (staff: boolean) => (staff ? "/staff/tickets" : "/tickets");

export async function loader({ request, params }: LoaderFunctionArgs) {
  const q = new URL(request.url).searchParams;
  const staff = staffPath(request);
  const base = {
    staff,
    csrf: csrfCookie(request),
    state: q.get("state") ?? "",
    booking: q.get("booking") ?? "",
    detail: null as S["TicketDetail"] | null,
    privateTicket: null as S["StaffTicket"] | null,
    list: [] as S["TicketSummary"][],
    actor: null as string | null,
    error: null as string | null,
    signIn: false,
  };
  try {
    const path =
      "/api/v1" +
      webBase(staff) +
      (params.id ? `/${encodeURIComponent(params.id)}` : `?${q}`);
    const r = await identityRequest(request, path);
    if (!r.response.ok)
      return data(
        {
          ...base,
          error: failure(r.response.status),
          signIn: r.response.status === 401,
        },
        { status: r.response.status },
      );
    if (!params.id)
      return data({ ...base, list: (r.body as S["TicketSummaries"]).data });
    if (!staff)
      return data({ ...base, detail: (r.body as S["TicketResponse"]).data });
    const me = await identityRequest(request, "/api/v1/me");
    const privateTicket = (r.body as S["StaffTicketResponse"]).data;
    const actor = me.response.ok ? (me.body as S["MeResponse"]).data.id : null;
    return data({
      ...base,
      detail: privateTicket.detail,
      privateTicket,
      actor,
    });
  } catch {
    return data({ ...base, error: failure(503) }, { status: 503 });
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
    if (!params.id && !staff && intent === "create") {
      input = {
        booking_id: f.get("booking")?.trim() || null,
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
          intent === "reply"
            ? { action: intent, body: f.get("body"), attachment_id }
            : intent === "resolve"
              ? { action: intent, resolution: f.get("body") }
              : intent === "assign"
                ? { action: intent, assignee_id: f.get("assignee") || null }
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
  children,
}: {
  intent: "create" | "reply";
  csrf: string;
  booking?: string;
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

export default function Tickets() {
  const {
    staff,
    csrf,
    list,
    state,
    booking,
    detail,
    privateTicket,
    actor,
    error,
    signIn,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const path = webBase(staff);
  const token = <input type="hidden" name="csrf" value={csrf} />;
  return (
    <main id="main" className="mx-auto max-w-4xl space-y-5 px-6 py-8">
      <nav className="flex flex-wrap gap-4">
        <Link className="underline" to={path}>
          {staff ? "Staff queue" : "My tickets"}
        </Link>
        <Link className="underline" to={staff ? "/staff/support" : "/support"}>
          {staff ? "Visitor inbox" : "Visitor support"}
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold">
        {detail?.ticket.subject ??
          (staff ? "Support workspace" : "Support tickets")}
      </h1>
      {(error ?? result?.error) && (
        <p role="alert" className="notice">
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
              />
            </section>
          )}
          <section className="account-card space-y-3">
            <h2>{staff ? "Ticket queue" : "Your requests"}</h2>
            <Form method="get" className="account-form">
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
              <button>Filter tickets</button>
            </Form>
            {list.length === 0 ? (
              <p>No matching tickets.</p>
            ) : (
              <ul className="space-y-2">
                {list.map((t) => (
                  <li key={t.id}>
                    <Link className="underline" to={`${path}/${t.id}`}>
                      {t.subject}
                    </Link>{" "}
                    · {t.state} · {t.priority}
                  </li>
                ))}
              </ul>
            )}
            {list.length === 50 && (
              <Link
                className="underline"
                to={`?state=${encodeURIComponent(state)}&before=${list.at(-1)?.id}`}
              >
                Older tickets
              </Link>
            )}
          </section>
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
            <h2>Public conversation</h2>
            <ol className="space-y-3">
              {detail.messages.map((m, i) => (
                <li key={i} className="rounded border p-3">
                  <p>
                    <strong>{m.staff ? "Support" : "Requester"}</strong> ·{" "}
                    {m.created_at.slice(0, 16).replace("T", " ")}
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
          {privateTicket && (
            <>
              <section className="account-card space-y-3">
                <h2>Staff actions</h2>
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
                      {n.body}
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
                      {e.action} · {e.created_at} · {e.actor_id}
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
