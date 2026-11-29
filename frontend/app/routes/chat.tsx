import { useEffect, useRef, useState, type FormEvent } from "react";
import { createApiClient } from "../lib/api-client";
import { deliver, enqueue, pending, queuePrefix } from "../lib/chat-queue";
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useLoaderData,
  useRevalidator,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "no-store" });

function message(status: number) {
  if (status === 401) return "Sign in to open your messages.";
  if (status === 403 || status === 404)
    return "This conversation or action is unavailable.";
  if (status === 409 || status === 422)
    return "Check the message and try again.";
  return "Messages are temporarily unavailable.";
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const q = new URL(request.url).searchParams;
  const base = {
    id: params.id ?? null,
    account: null as string | null,
    notify: false,
    csrf: csrfCookie(request),
    key: crypto.randomUUID(),
    search: q.get("q") ?? "",
    before: q.get("before") ?? "",
    error: null as string | null,
    conversations: [] as S["Conversation"][],
    messages: [] as S["Message"][],
    messagingBlocked: false,
  };
  try {
    const cursor = q.get("inbox_before");
    const list = await identityRequest(
      request,
      "/api/v1/conversations" +
        (cursor ? `?before=${encodeURIComponent(cursor)}` : ""),
    );
    if (!list.response.ok)
      return data(
        { ...base, error: message(list.response.status) },
        { status: list.response.status },
      );
    const conversations = (list.body as S["ConversationsResponse"]).data;
    if (!params.id) return data({ ...base, conversations });
    const history = await identityRequest(
      request,
      `/api/v1/conversations/${encodeURIComponent(params.id)}?${q}`,
    );
    if (!history.response.ok)
      return data(
        { ...base, conversations, error: message(history.response.status) },
        { status: history.response.status },
      );
    const me = await identityRequest(request, "/api/v1/me");
    return data({
      ...base,
      conversations,
      account: me.response.ok ? (me.body as S["MeResponse"]).data.id : null,
      notify:
        me.response.ok &&
        !!(me.body as S["MeResponse"]).data.preferences.chat_notifications,
      messages: (history.body as S["MessagesResponse"]).data,
      messagingBlocked:
        (history.body as S["MessagesResponse"]).messaging_blocked ?? false,
    });
  } catch {
    return data({ ...base, error: message(503) }, { status: 503 });
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const f = await readIdentityForm(request, 65536);
    const intent = f.get("intent");
    if (intent === "open") {
      const booking = encodeURIComponent(f.get("booking") ?? "");
      const r = await identityRequest(
        request,
        `/api/v1/booking-conversations/${booking}`,
        "POST",
        undefined,
        false,
        f.get("csrf") ?? "",
      );
      if (!r.response.ok)
        return data(
          { error: message(r.response.status) },
          { status: r.response.status },
        );
      return redirect(
        `/chat/${encodeURIComponent((r.body as { data: { message: string } }).data.message)}`,
        303,
      );
    }
    if (!params.id) return data({ error: message(404) }, { status: 404 });
    const command =
      intent === "send"
        ? {
            action: intent,
            client_message_id: f.get("key"),
            body: f.get("body"),
            reply_to: f.get("reply") || null,
            attachment_id: f.get("attachment") || null,
          }
        : intent === "edit"
          ? { action: intent, id: f.get("message"), body: f.get("body") }
          : intent === "delete" || intent === "hide"
            ? { action: intent, id: f.get("message") }
            : intent === "read"
              ? { action: intent, through: f.get("message") }
              : intent === "archive"
                ? { action: intent, archived: f.get("archived") === "true" }
                : null;
    const moderation =
      intent === "block_messaging"
        ? { action: intent, blocked: f.get("blocked") === "true" }
        : intent === "report_message"
          ? { action: intent, id: f.get("message"), reason: f.get("reason") }
          : null;
    if (!command && !moderation)
      return data({ error: message(422) }, { status: 422 });
    const r = await identityRequest(
      request,
      `/api/v1/conversations/${encodeURIComponent(params.id)}`,
      "POST",
      command ?? moderation,
      false,
      f.get("csrf") ?? "",
    );
    if (!r.response.ok) {
      const failure = r.body as S["IdentityErrorResponse"] | null;
      return data(
        {
          error:
            failure?.error?.code === "CHAT_MESSAGING_PAUSED"
              ? "Messaging is paused in this conversation."
              : message(r.response.status),
        },
        { status: r.response.status },
      );
    }
    if (intent === "report_message")
      return data({ error: null, notice: "Message reported for review." });
    return redirect(`/chat/${encodeURIComponent(params.id)}`, 303);
  } catch {
    return data({ error: message(503) }, { status: 503 });
  }
}

export default function Chat() {
  const {
    id,
    account,
    notify,
    csrf,
    key,
    search,
    before,
    error,
    conversations,
    messages,
    messagingBlocked,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const { revalidate } = useRevalidator();
  const refreshRoute = useRef(revalidate);
  refreshRoute.current = revalidate;
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [presence, setPresence] = useState({ online: false, typing: false });
  const [permission, setPermission] =
    useState<NotificationPermission>("default");
  const typedAt = useRef(0);
  const lastMessage = useRef<{ conversation: string; sequence: bigint } | null>(
    null,
  );
  useEffect(() => {
    setDraft("");
    setAttachment("");
    setUploadError("");
    setUploading(false);
  }, [id]);
  useEffect(() => {
    if (!id || error || before || search) return;
    const stream = new EventSource(
      `/api/v1/conversations/${encodeURIComponent(id)}/events`,
    );
    const refresh = () => {
      void refreshRoute.current();
    };
    stream.addEventListener("changed", refresh);
    return () => stream.close();
  }, [id, error, before, search]);
  useEffect(() => {
    if ("Notification" in window) setPermission(Notification.permission);
    if (!id || error || !messages[0] || search || before) return;
    const latest = messages[0];
    if (lastMessage.current?.conversation !== id) {
      lastMessage.current = { conversation: id, sequence: BigInt(latest.id) };
      return;
    }
    if (BigInt(latest.id) > lastMessage.current.sequence) {
      lastMessage.current.sequence = BigInt(latest.id);
      if (
        notify &&
        !latest.mine &&
        document.hidden &&
        "Notification" in window &&
        Notification.permission === "granted"
      )
        new Notification("New FindoTrip booking message", {
          tag: `findotrip-${id}`,
        });
    }
  }, [id, messages, error, notify, search, before]);

  const presencePath = id
    ? `/api/v1/conversations/${encodeURIComponent(id)}/presence`
    : null;
  useEffect(() => {
    if (!presencePath || !csrf || error) return;
    let alive = true;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        await fetch(presencePath, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ typing: false }),
          signal: AbortSignal.timeout(5000),
        });
        const r = await fetch(presencePath, {
          signal: AbortSignal.timeout(5000),
        });
        if (r.ok && alive)
          setPresence(((await r.json()) as S["PresenceResponse"]).data);
      } catch {
        if (alive) setPresence({ online: false, typing: false });
      }
    };
    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 4000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [presencePath, csrf, error]);

  function typing(value: string) {
    setDraft(value);
    if (!presencePath || !value.trim() || Date.now() - typedAt.current < 4000)
      return;
    typedAt.current = Date.now();
    void fetch(presencePath, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
      body: JSON.stringify({ typing: true }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => {});
  }

  async function upload(file: File, form: HTMLInputElement) {
    setUploadError("");
    if (
      !navigator.onLine ||
      file.size < 1 ||
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png"].includes(file.type)
    ) {
      setUploadError(
        "Choose a JPEG or PNG up to 5 MB while online. Reattach the file after reconnecting.",
      );
      return;
    }
    setUploading(true);
    try {
      const client = createApiClient({
        origin: window.location.origin,
        csrfToken: () => csrf,
      });
      const r = await client.initiateUpload({
        purpose: "chat_photo",
        content_type: file.type,
        size: file.size,
      });
      await client.uploadBytes(
        r.data.id,
        new Uint8Array(await file.arrayBuffer()),
      );
      await client.completeUpload(r.data.id);
      if (form.isConnected) setAttachment(r.data.id);
    } catch {
      if (form.isConnected)
        setUploadError(
          "The upload failed. Reattach the photo and try again while online.",
        );
    } finally {
      if (form.isConnected) setUploading(false);
    }
  }

  const prefix = account && id ? queuePrefix(account, id) : null;
  const [queued, setQueued] = useState(0);
  const [queueMessage, setQueueMessage] = useState("");
  const sending = useRef(false);
  const flush = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    if (!id || !prefix || !csrf || error) return;
    const attempt = async () => {
      if (sending.current) return;
      sending.current = true;
      try {
        setQueued(pending(localStorage, prefix).length);
        if (messagingBlocked || !navigator.onLine) return;
        const count = await deliver(localStorage, prefix, async (draft) => {
          const response = await fetch(
            `/api/v1/conversations/${encodeURIComponent(id)}`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-CSRF-Token": csrf,
              },
              body: JSON.stringify(draft),
              signal: AbortSignal.timeout(8000),
            },
          );
          if (!response.ok && response.status < 500) {
            const failure = (await response
              .clone()
              .json()
              .catch(() => null)) as S["IdentityErrorResponse"] | null;
            setQueueMessage(
              failure?.error?.code === "CHAT_MESSAGING_PAUSED"
                ? "Messaging is paused. Queued messages will wait."
                : "A queued message could not send. Review it or discard the queue.",
            );
          }
          return response;
        });
        if (count > 0) {
          setQueueMessage("");
          void refreshRoute.current();
        }
        setQueued(pending(localStorage, prefix).length);
      } catch {
        setQueueMessage(
          "Queued messages will retry when the connection returns.",
        );
      } finally {
        sending.current = false;
      }
    };
    flush.current = attempt;
    void attempt();
    const timer = window.setInterval(() => {
      void attempt();
    }, 10000);
    const online = () => {
      void attempt();
    };
    window.addEventListener("online", online);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", online);
      flush.current = async () => {};
    };
  }, [id, prefix, csrf, error, messagingBlocked]);

  function queueSend(event: FormEvent<HTMLFormElement>) {
    if (!prefix || !draft.trim()) return;
    const form = new FormData(event.currentTarget);
    try {
      const queued = enqueue(localStorage, prefix, {
        action: "send",
        client_message_id: crypto.randomUUID(),
        body: draft,
        reply_to: String(form.get("reply") ?? "") || null,
        attachment_id: attachment || null,
      });
      event.preventDefault();
      if (!queued) {
        setQueueMessage(
          "This device already has 20 queued messages for this conversation.",
        );
        return;
      }
      setDraft("");
      setAttachment("");
      setQueueMessage("");
      setQueued(pending(localStorage, prefix).length);
      void flush.current();
    } catch {
      // Form submission works when this browser blocks local storage.
    }
  }

  const chosen = conversations.find((c) => c.id === id);
  const token = <input type="hidden" name="csrf" value={csrf} />;
  const latest = messages[0];
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-6xl space-y-4 px-5 py-8"
    >
      <Link className="underline" to="/bookings">
        Bookings
      </Link>
      {" · "}
      <Link className="underline" to="/support">
        Visitor support
      </Link>
      <h1 className="text-3xl font-semibold">Booking messages</h1>
      {(error ?? result?.error) && (
        <p role="alert" className="notice">
          {error ?? result?.error}
        </p>
      )}
      {result && "notice" in result && <p role="status">{result.notice}</p>}
      {error && !csrf && (
        <Link className="underline" to="/login">
          Sign in
        </Link>
      )}
      <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
        <nav aria-label="Conversations" className="account-card">
          {conversations.length === 0 && !error && (
            <p>Open a submitted booking to start a conversation.</p>
          )}
          <ul className="space-y-2">
            {conversations.map((c) => (
              <li key={c.id}>
                <Link
                  aria-current={c.id === id ? "page" : undefined}
                  className="underline"
                  to={`/chat/${c.id}`}
                >
                  {c.title}
                </Link>
                {c.unread > 0 && <> · {c.unread} unread</>}
                {c.archived && <> · Archived</>}
              </li>
            ))}
          </ul>
          {conversations.length === 100 && (
            <Link
              className="underline"
              to={`/chat?inbox_before=${conversations.at(-1)?.id}`}
            >
              Older conversations
            </Link>
          )}
        </nav>
        {id && !error && (
          <section className="account-card space-y-4">
            <h2>{chosen?.title ?? "Conversation"}</h2>
            {presence.typing ? (
              <p aria-live="polite">The other participant is typing…</p>
            ) : presence.online ? (
              <p>Participant online</p>
            ) : null}
            {notify && permission === "default" && (
              <button
                type="button"
                className="underline"
                onClick={() => {
                  if ("Notification" in window)
                    void Notification.requestPermission().then(setPermission);
                }}
              >
                Enable browser alerts
              </button>
            )}
            <Form method="get" className="account-form">
              <label className="field">
                Search conversation
                <input name="q" maxLength={100} defaultValue={search} />
              </label>
              <button>Search</button>
            </Form>
            <Form method="post" className="account-form">
              {token}
              <input
                type="hidden"
                name="archived"
                value={String(!chosen?.archived)}
              />
              <button name="intent" value="archive">
                {chosen?.archived ? "Unarchive" : "Archive for me"}
              </button>
            </Form>
            <Form method="post" className="account-form">
              {token}
              <input
                type="hidden"
                name="blocked"
                value={String(!messagingBlocked)}
              />
              <button name="intent" value="block_messaging">
                {messagingBlocked ? "Resume messaging" : "Pause messaging"}
              </button>
            </Form>
            {messagingBlocked && (
              <p>New messages are paused for both participants.</p>
            )}
            {!search && !before && latest && (chosen?.unread ?? 0) > 0 && (
              <Form method="post" className="account-form">
                {token}
                <input type="hidden" name="message" value={latest.id} />
                <button name="intent" value="read">
                  Mark messages read
                </button>
              </Form>
            )}
            {messages.length === 0 && (
              <p>{search ? "No matching messages." : "No messages yet."}</p>
            )}
            <ol className="space-y-3">
              {[...messages].reverse().map((m) => (
                <li key={m.id} className="rounded border p-3">
                  <p>
                    {m.mine ? "You" : "Booking participant"} ·{" "}
                    <time dateTime={m.created_at}>
                      {m.created_at.slice(0, 16).replace("T", " ")}
                    </time>
                    {m.edited_at ? " · Edited" : ""}
                    {m.mine &&
                    chosen &&
                    BigInt(m.id) <= BigInt(chosen.peer_read_through)
                      ? " · Read"
                      : ""}
                  </p>
                  {m.reply_to && <p>Reply to message {m.reply_to}</p>}
                  <p className="whitespace-pre-wrap break-words">
                    {m.body ?? "Message deleted"}
                  </p>
                  {m.attachment_id && (
                    <a href={`/api/v1/media/${m.attachment_id}`}>
                      <img
                        alt="Photo attached to this message"
                        loading="lazy"
                        className="mt-2 max-h-56 rounded"
                        src={`/api/v1/media/${m.attachment_id}?variant=thumbnail`}
                      />
                    </a>
                  )}
                  {!m.mine && (
                    <Form method="post">
                      {token}
                      <input type="hidden" name="message" value={m.id} />
                      <button className="underline" name="intent" value="hide">
                        Hide for me
                      </button>
                    </Form>
                  )}
                  {!m.mine && m.body && (
                    <details>
                      <summary>Report message</summary>
                      <Form method="post" className="account-form">
                        {token}
                        <input type="hidden" name="message" value={m.id} />
                        <label className="field">
                          Reason for reporting
                          <textarea
                            name="reason"
                            minLength={3}
                            maxLength={800}
                            required
                          />
                        </label>
                        <button name="intent" value="report_message">
                          Submit report
                        </button>
                      </Form>
                    </details>
                  )}
                  {m.mine && m.body && (
                    <details>
                      <summary>Edit or delete</summary>
                      <Form method="post" className="account-form">
                        {token}
                        <input type="hidden" name="message" value={m.id} />
                        <label className="field">
                          Message
                          <textarea
                            name="body"
                            defaultValue={m.body}
                            maxLength={4000}
                            required
                          />
                        </label>
                        <button
                          name="intent"
                          value="edit"
                          disabled={messagingBlocked}
                        >
                          Save edit
                        </button>
                      </Form>
                      <Form method="post" className="account-form">
                        {token}
                        <input type="hidden" name="message" value={m.id} />
                        <button name="intent" value="delete">
                          Delete message
                        </button>
                      </Form>
                    </details>
                  )}
                </li>
              ))}
            </ol>
            {messages.length === 50 && (
              <Link
                className="underline"
                to={`?before=${messages.at(-1)?.id}&q=${encodeURIComponent(search)}`}
              >
                Older messages
              </Link>
            )}
            {(search || before) && (
              <Link className="underline" to={`/chat/${id}`}>
                Latest messages
              </Link>
            )}
            {queued > 0 && (
              <div className="notice" role="status">
                {queued} queued on this device. {queueMessage}
                <p>
                  <button
                    type="button"
                    className="underline"
                    onClick={() => {
                      if (prefix && !sending.current) {
                        for (const [key] of pending(localStorage, prefix))
                          localStorage.removeItem(key);
                        setQueued(0);
                        setQueueMessage("");
                      }
                    }}
                  >
                    Discard queued messages
                  </button>
                </p>
              </div>
            )}
            <Form
              method="post"
              className="account-form"
              reloadDocument
              onSubmit={queueSend}
            >
              {token}
              <input type="hidden" name="key" value={key} />
              <label className="field">
                Reply to
                <select name="reply">
                  <option value="">New message</option>
                  {messages
                    .filter((m) => m.body)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.body?.slice(0, 70)}
                      </option>
                    ))}
                </select>
              </label>
              <label className="field">
                Message
                <textarea
                  name="body"
                  required
                  maxLength={4000}
                  value={draft}
                  onChange={(e) => typing(e.target.value)}
                />
              </label>
              <input type="hidden" name="attachment" value={attachment} />
              <label className="field">
                Attach a private photo
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.currentTarget.files?.[0];
                    if (file) void upload(file, e.currentTarget);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
              {attachment && (
                <div>
                  <img
                    alt="Attached photo preview"
                    className="h-24 rounded"
                    src={`/api/v1/media/${attachment}?variant=thumbnail`}
                  />
                  <button type="button" onClick={() => setAttachment("")}>
                    Remove photo
                  </button>
                </div>
              )}
              {uploading && <p role="status">Uploading photo…</p>}
              {uploadError && <p role="alert">{uploadError}</p>}
              <button
                name="intent"
                value="send"
                disabled={uploading || messagingBlocked}
              >
                Send message
              </button>
            </Form>
          </section>
        )}
      </div>
    </main>
  );
}
