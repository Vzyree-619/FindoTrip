import { useEffect, useState, type FormEvent } from "react";
import {
  Form,
  Link,
  data,
  redirect,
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

type S = components["schemas"];
const api = "/api/v1/visitor-support";
export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = new URL(request.url).pathname.startsWith("/staff/support");
  const base = {
    staff,
    csrf: csrfCookie(request),
    list: [] as S["VisitorThread"][],
    thread: null as S["VisitorThread"] | null,
    error: null as string | null,
  };
  if (!staff) return data(base);
  try {
    const path =
      "/api/v1/staff/visitor-inbox" +
      (params.id ? `/${encodeURIComponent(params.id)}` : "");
    const r = await identityRequest(request, path);
    if (!r.response.ok)
      return data(
        {
          ...base,
          error: "Staff access is required, or this visitor session expired.",
        },
        { status: r.response.status },
      );
    return data(
      params.id
        ? { ...base, thread: (r.body as S["VisitorResponse"]).data }
        : { ...base, list: (r.body as S["VisitorInbox"]).data },
    );
  } catch {
    return data(
      { ...base, error: "Support inbox is unavailable." },
      { status: 503 },
    );
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin() || !params.id)
    return data(
      { error: "This support action is unavailable." },
      { status: 403 },
    );
  try {
    const f = await readIdentityForm(request, 32000);
    const path = `/api/v1/staff/visitor-inbox/${encodeURIComponent(params.id)}`;
    const r = await identityRequest(
      request,
      path,
      "POST",
      { body: f.get("body") },
      false,
      f.get("csrf") ?? "",
    );
    if (!r.response.ok)
      return data(
        { error: "The reply could not be sent." },
        { status: r.response.status },
      );
    return redirect(`/staff/support/${encodeURIComponent(params.id)}`, 303);
  } catch {
    return data({ error: "The reply could not be sent." }, { status: 503 });
  }
}

function History({ thread }: { thread: S["VisitorThread"] }) {
  return (
    <ol className="space-y-3">
      {thread.messages.map((m) => (
        <li key={m.id} className="rounded border p-3">
          <p>
            <strong>{m.staff ? "Support" : "Visitor"}</strong> ·{" "}
            <time dateTime={m.created_at}>
              {m.created_at.slice(0, 16).replace("T", " ")}
            </time>
          </p>
          <p className="whitespace-pre-wrap break-words">{m.body}</p>
        </li>
      ))}
    </ol>
  );
}
function GuestPane() {
  const [thread, setThread] = useState<S["VisitorThread"] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const threadId = thread?.id;
  useEffect(() => {
    let current = true;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch(api, { signal: AbortSignal.timeout(5000) });
        if (!current) return;
        if (r.ok) {
          const response = (await r.json()) as S["VisitorResponse"];
          if (current)
            setThread((previous) => {
              if (previous && previous.id !== threadId) return previous;
              const last = previous?.messages.at(-1)?.id;
              const found = response.data.messages.at(-1)?.id;
              return last && (!found || BigInt(last) > BigInt(found))
                ? previous
                : response.data;
            });
        } else if (r.status === 401 && current) {
          setThread((previous) =>
            previous?.id === threadId ? null : previous,
          );
        }
      } catch {
        /* Keep the last successful thread while the connection is down. */
      }
    };
    void refresh();
    const timer = threadId
      ? window.setInterval(() => {
          void refresh();
        }, 6000)
      : undefined;
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [threadId]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch(thread ? api + "/messages" : api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: thread ? JSON.stringify({ body: draft }) : undefined,
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) {
        if (r.status === 401) setThread(null);
        setError(
          r.status === 429
            ? "Too many requests. Try again later."
            : "Support could not save the request. Try again.",
        );
        return;
      }
      setThread(((await r.json()) as S["VisitorResponse"]).data);
      if (thread) setDraft("");
    } catch {
      setError(
        "The connection was interrupted. Refresh the conversation before resending.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="account-card space-y-3">
      <p>
        Visitor conversations expire after 24 hours. For booking details, sign
        in and open your booking messages.
      </p>
      {thread ? <History thread={thread} /> : null}
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <Form className="account-form" onSubmit={send}>
        {thread && (
          <label className="field">
            Message
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              required
              maxLength={2000}
            />
          </label>
        )}
        <button disabled={busy}>
          {thread ? "Send to support" : "Start a visitor conversation"}
        </button>
      </Form>
    </section>
  );
}

export default function Support() {
  const { staff, csrf, list, thread, error } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-4 px-6 py-8"
    >
      <nav className="flex flex-wrap gap-4">
        <Link className="underline" to="/chat">
          Booking messages
        </Link>
        {staff ? (
          <Link className="underline" to="/staff/support">
            Staff inbox
          </Link>
        ) : (
          <Link className="underline" to="/staff/support">
            Staff inbox
          </Link>
        )}
        <Link className="underline" to={staff ? "/staff/tickets" : "/tickets"}>
          {staff ? "Staff ticket queue" : "Sign-in support tickets"}
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold">
        {staff ? "Visitor support inbox" : "Visitor support"}
      </h1>
      {(error ?? result?.error) && (
        <p role="alert" className="notice">
          {error ?? result?.error}
        </p>
      )}
      {!staff ? (
        <GuestPane />
      ) : (
        !error &&
        (thread ? (
          <section className="account-card">
            <History thread={thread} />
            <Form method="post" className="account-form">
              <input type="hidden" name="csrf" value={csrf} />
              <label className="field">
                Reply
                <textarea name="body" required maxLength={2000} />
              </label>
              <button>Send reply</button>
            </Form>
          </section>
        ) : (
          <ul className="account-card">
            {list.length === 0 ? (
              <li>No active visitor messages.</li>
            ) : (
              list.map((t) => (
                <li key={t.id}>
                  <Link className="underline" to={`/staff/support/${t.id}`}>
                    Visitor {t.id.slice(0, 8)}
                  </Link>
                </li>
              ))
            )}
          </ul>
        ))
      )}
    </main>
  );
}
