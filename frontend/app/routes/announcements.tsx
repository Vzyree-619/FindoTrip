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
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "no-store" });
const audienceLabels: Record<string, string> = {
  all: "All opted-in accounts",
  travelers: "Opted-in travelers",
  providers: "Opted-in approved providers",
};
const isStaff = (request: Request) =>
  new URL(request.url).pathname.startsWith("/staff/");
const baseRoute = (staff: boolean) =>
  staff ? "/staff/broadcasts" : "/announcements";

function errorText(status: number) {
  return (
    (
      {
        401: "Sign in to view announcements.",
        403: "Your account cannot perform this action.",
        404: "This announcement is unavailable.",
        409: "The broadcast already changed. Refresh and try again.",
        422: "Check the title, audience, and scheduled time. Schedule at least 30 seconds ahead and within 90 days.",
      } as Record<number, string>
    )[status] ?? "Announcements are temporarily unavailable."
  );
}

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = isStaff(request);
  const q = new URL(request.url).searchParams;
  const base = {
    staff,
    key: crypto.randomUUID(),
    csrf: csrfCookie(request),
    announcements: null as S["Inbox"] | null,
    broadcasts: [] as S["Broadcast"][],
    error: null as string | null,
    signIn: false,
  };
  try {
    const result = await identityRequest(
      request,
      staff ? "/api/v1/staff/broadcasts" : `/api/v1/me/announcements?${q}`,
    );
    if (!result.response.ok)
      return data(
        {
          ...base,
          error: errorText(result.response.status),
          signIn: result.response.status === 401,
        },
        { status: result.response.status },
      );
    return data(
      staff
        ? { ...base, broadcasts: (result.body as S["BroadcastsResponse"]).data }
        : { ...base, announcements: (result.body as S["InboxResponse"]).data },
    );
  } catch {
    return data({ ...base, error: errorText(503) }, { status: 503 });
  }
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  const staff = isStaff(request);
  try {
    const f = await readIdentityForm(request, 40000);
    const intent = f.get("intent");
    let path: string, payload: unknown;
    if (staff && intent === "schedule") {
      const when = f.get("scheduled_at") ?? "";
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when))
        return data({ error: errorText(422) }, { status: 422 });
      path = "/api/v1/staff/broadcasts";
      payload = {
        request_key: f.get("key"),
        audience: f.get("audience"),
        subject: f.get("subject"),
        body: f.get("body"),
        scheduled_at: `${when}:00+05:00`,
      };
    } else if (staff && intent === "cancel") {
      path = `/api/v1/staff/broadcasts/${encodeURIComponent(f.get("id") ?? "")}/cancel`;
    } else if (!staff && intent === "preference") {
      path = "/api/v1/me/announcements/preference";
      payload = { opted_in: f.has("opted_in") };
    } else if (!staff && intent === "read") {
      path = `/api/v1/me/announcements/${encodeURIComponent(f.get("id") ?? "")}/read`;
    } else return data({ error: errorText(422) }, { status: 422 });
    const r = await identityRequest(
      request,
      path,
      "POST",
      payload,
      false,
      f.get("csrf") ?? "",
    );
    if (!r.response.ok)
      return data(
        { error: errorText(r.response.status) },
        { status: r.response.status },
      );
    return redirect(baseRoute(staff), 303);
  } catch {
    return data({ error: errorText(503) }, { status: 503 });
  }
}

const pakistanTime = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  dateStyle: "medium",
  timeStyle: "short",
});
function time(instant: string) {
  return (
    <time dateTime={instant}>{pakistanTime.format(new Date(instant))} PKT</time>
  );
}

export default function Announcements() {
  const { staff, key, csrf, announcements, broadcasts, error, signIn } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const token = <input type="hidden" name="csrf" value={csrf} />;
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-4xl space-y-5 px-6 py-8"
    >
      <nav className="flex gap-4">
        <Link className="underline" to={staff ? "/staff/tickets" : "/account"}>
          {staff ? "Staff ticket queue" : "My account"}
        </Link>
        {staff && (
          <Link className="underline" to="/announcements">
            Personal announcements
          </Link>
        )}
      </nav>
      <h1 className="text-3xl font-semibold">
        {staff ? "Scheduled broadcasts" : "Announcements"}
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
      {staff && !error && (
        <>
          <section className="account-card">
            <h2>Schedule a broadcast</h2>
            <p>
              Only verified accounts that opt in receive these messages in
              FindoTrip.
            </p>
            <Form method="post" className="account-form">
              {token}
              <input type="hidden" name="key" value={key} />
              <label className="field">
                Recipient group
                <select name="audience">
                  {Object.entries(audienceLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Subject
                <input name="subject" required minLength={3} maxLength={120} />
              </label>
              <label className="field">
                Message
                <textarea name="body" required maxLength={3000} />
              </label>
              <label className="field">
                Delivery date and time (Pakistan time)
                <input name="scheduled_at" type="datetime-local" required />
              </label>
              <button name="intent" value="schedule" disabled={busy}>
                Schedule in-app broadcast
              </button>
            </Form>
          </section>
          <section className="account-card space-y-3">
            <h2>Recent broadcasts</h2>
            {broadcasts.length === 0 && <p>No broadcasts scheduled yet.</p>}
            {broadcasts.map((b) => (
              <article key={b.id} className="space-y-2 rounded border p-4">
                <h3 className="font-semibold">{b.subject}</h3>
                <p>
                  {audienceLabels[b.audience]} · {time(b.scheduled_at)} ·{" "}
                  {b.status}
                </p>
                <p className="whitespace-pre-wrap break-words">{b.body}</p>
                {b.delivered_at && (
                  <p>
                    Delivered {time(b.delivered_at)} · {b.recipients} recipients
                    · {b.reads} read
                  </p>
                )}
                {b.cancellation_reason && <p>{b.cancellation_reason}</p>}
                {b.status === "scheduled" && (
                  <Form method="post" className="account-form">
                    {token}
                    <input type="hidden" name="id" value={b.id} />
                    <button disabled={busy} name="intent" value="cancel">
                      Cancel scheduled broadcast
                    </button>
                  </Form>
                )}
              </article>
            ))}
          </section>
        </>
      )}
      {announcements && (
        <>
          <section className="account-card">
            <h2>Notification preference</h2>
            <Form className="account-form" method="post">
              {token}
              <label>
                <input
                  name="opted_in"
                  type="checkbox"
                  defaultChecked={announcements.opted_in}
                />{" "}
                Receive in-app announcements from FindoTrip
              </label>
              <button name="intent" value="preference" disabled={busy}>
                Save preference
              </button>
            </Form>
          </section>
          <section className="account-card space-y-3">
            <h2>Inbox · {announcements.unread} unread</h2>
            {announcements.items.length === 0 && <p>No announcements yet.</p>}
            {announcements.items.map((item) => (
              <article key={item.id} className="space-y-2 rounded border p-4">
                <h3 className="font-semibold">{item.subject}</h3>
                <p>
                  {time(item.delivered_at)} · {item.read_at ? "Read" : "Unread"}
                </p>
                <p className="whitespace-pre-wrap break-words">{item.body}</p>
                {!item.read_at && (
                  <Form method="post" className="account-form">
                    {token}
                    <input type="hidden" name="id" value={item.id} />
                    <button name="intent" value="read" disabled={busy}>
                      Mark as read
                    </button>
                  </Form>
                )}
              </article>
            ))}
            {announcements.items.length === 50 && (
              <Link
                className="underline"
                to={`?before=${announcements.items.at(-1)?.id}`}
              >
                Older announcements
              </Link>
            )}
          </section>
        </>
      )}
    </main>
  );
}
