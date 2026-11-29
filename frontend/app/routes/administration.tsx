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
const accountStates = ["active", "suspended", "banned", "deactivated"];
const bookingStates = [
  "held",
  "requested",
  "confirmed",
  "rejected",
  "cancelled",
  "expired",
  "completed",
  "no_show",
];
const actions: Record<string, string> = {
  suspend: "Suspend account",
  reinstate: "Reinstate account",
  ban: "Ban account",
  lift_ban: "Lift account ban",
  verify: "Record manual email verification",
  grant_admin: "Grant administrator role",
  remove_admin: "Remove administrator role",
};

const passwordActions = ["grant_admin", "remove_admin", "ban", "lift_ban"];

function errorText(status: number) {
  return (
    (
      {
        401: "Sign in or check your current password.",
        403: "Administrator access is required.",
        404: "This account or cursor is unavailable.",
        409: "The account state does not allow this change.",
        422: "Check the filters and reason.",
      } as Record<number, string>
    )[status] ?? "Administration is temporarily unavailable."
  );
}

const isBooking = (request: Request) =>
  new URL(request.url).pathname.startsWith("/admin/bookings");
const date = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  dateStyle: "medium",
  timeStyle: "short",
});

const pakistanDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Karachi",
});
const calendarLabel = new Intl.DateTimeFormat("en-PK", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});
const atMidnight = (day: string) => `${day}T00:00:00+05:00`;
function shiftDay(day: string, amount: number) {
  const utc = new Date(`${day}T00:00:00Z`);
  utc.setUTCDate(utc.getUTCDate() + amount);
  return utc.toISOString().slice(0, 10);
}
function validDay(day: string) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day) || day >= "9999-01-01")
    return false;
  const value = new Date(`${day}T00:00:00Z`);
  return (
    Number.isFinite(value.valueOf()) && value.toISOString().slice(0, 10) === day
  );
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const booking = isBooking(request),
    url = new URL(request.url),
    q = url.searchParams;
  const calendar = url.pathname === "/admin/bookings/calendar";
  const week = calendar
    ? q.get("week") || pakistanDay.format(new Date())
    : null;
  const base = {
    booking,
    week,
    csrf: csrfCookie(request),
    filters: Object.fromEntries(q),
    accounts: [] as S["Account"][],
    bookings: [] as S["AdminBooking"][],
    detail: null as S["AccountView"] | null,
    error: null as string | null,
    signIn: false,
  };
  try {
    const forwarded = new URLSearchParams(q);
    for (const key of [...forwarded.keys()])
      if (!forwarded.get(key)) forwarded.delete(key);
    if (week) {
      if (!validDay(week))
        return data(
          { ...base, error: "Choose a valid calendar date." },
          { status: 422 },
        );
      forwarded.delete("week");
      forwarded.set("from", week);
      forwarded.set("to", shiftDay(week, 7));
    }
    if (booking) {
      for (const k of ["from", "to"]) {
        const value = forwarded.get(k);
        if (value && /^\d{4}-\d{2}-\d{2}$/.test(value))
          forwarded.set(k, atMidnight(value));
      }
    }
    const r = await identityRequest(
      request,
      booking
        ? `/api/v1/admin/bookings?${forwarded}`
        : params.id
          ? `/api/v1/admin/accounts/${encodeURIComponent(params.id)}`
          : `/api/v1/admin/accounts?${forwarded}`,
    );
    if (!r.response.ok)
      return data(
        {
          ...base,
          error: errorText(r.response.status),
          signIn: r.response.status === 401,
        },
        { status: r.response.status },
      );
    if (booking)
      return data({
        ...base,
        bookings: (r.body as S["AdminBookingsResponse"]).data,
      });
    if (params.id)
      return data({
        ...base,
        detail: (r.body as S["AdminAccountResponse"]).data,
      });
    return data({
      ...base,
      accounts: (r.body as S["AdminAccountsResponse"]).data,
    });
  } catch {
    return data({ ...base, error: errorText(503) }, { status: 503 });
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin() || !params.id)
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const f = await readIdentityForm(request);
    const action = f.get("action") ?? "";
    if (action === "review_appeal") {
      const appeal = f.get("appeal") ?? "";
      const decision = f.get("decision");
      if (decision !== "approve" && decision !== "decline")
        return data({ error: errorText(422) }, { status: 422 });
      const result = await identityRequest(
        request,
        `/api/v1/admin/account-appeals/${encodeURIComponent(appeal)}`,
        "POST",
        {
          approve: decision === "approve",
          reason: f.get("reason"),
          password: f.get("password"),
        },
        false,
        f.get("csrf") ?? "",
      );
      if (!result.response.ok)
        return data(
          { error: errorText(result.response.status) },
          { status: result.response.status },
        );
      return redirect(`/admin/accounts/${encodeURIComponent(params.id)}`, 303);
    }
    if (!Object.hasOwn(actions, action))
      return data({ error: errorText(422) }, { status: 422 });
    const duration = f.get("duration_hours");
    if (
      action === "suspend" &&
      duration &&
      (!/^\d+$/.test(duration) ||
        Number(duration) < 1 ||
        Number(duration) > 720)
    )
      return data(
        { error: "Enter a suspension duration from 1 to 720 hours." },
        { status: 422 },
      );
    const payload = {
      action,
      reason: f.get("reason"),
      ...(passwordActions.includes(action)
        ? { password: f.get("password") }
        : {}),
      ...(action === "suspend" && duration
        ? { duration_hours: Number(duration) }
        : {}),
    };
    const path = `/api/v1/admin/accounts/${encodeURIComponent(params.id)}`;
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
    return redirect(`/admin/accounts/${encodeURIComponent(params.id)}`, 303);
  } catch {
    return data({ error: errorText(503) }, { status: 503 });
  }
}

function Filter({
  name,
  label,
  values,
  value,
}: {
  name: string;
  label: string;
  values: Record<string, string>;
  value?: string;
}) {
  return (
    <label className="field">
      {label}
      <select name={name} defaultValue={value ?? ""}>
        <option value="">Any</option>
        {Object.entries(values).map(([key, text]) => (
          <option value={key} key={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
const options = (values: string[]) =>
  Object.fromEntries(values.map((s) => [s, s.replaceAll("_", " ")]));

function BookingList({ bookings }: { bookings: S["AdminBooking"][] }) {
  return (
    <ul className="space-y-4">
      {bookings.map((b) => (
        <li key={b.id}>
          <Link className="underline font-semibold" to={`/bookings/${b.id}`}>
            {b.title}
          </Link>
          <p>
            {b.kind} · {b.status.replaceAll("_", " ")}
          </p>
          <p>
            {date.format(new Date(b.service_start))} to{" "}
            {date.format(new Date(b.service_end))} PKT
          </p>
        </li>
      ))}
    </ul>
  );
}

function BookingCalendar({
  bookings,
  week,
  filters,
}: {
  bookings: S["AdminBooking"][];
  week: string;
  filters: Record<string, string>;
}) {
  const weekLink = (day: string) => {
    const q = new URLSearchParams(filters);
    q.delete("before");
    q.set("week", day);
    return `?${q}`;
  };
  return (
    <>
      <nav className="flex justify-between gap-4" aria-label="Calendar weeks">
        {validDay(shiftDay(week, -7)) && (
          <Link className="underline" to={weekLink(shiftDay(week, -7))}>
            Previous week
          </Link>
        )}
        {validDay(shiftDay(week, 7)) && (
          <Link className="underline" to={weekLink(shiftDay(week, 7))}>
            Next week
          </Link>
        )}
      </nav>
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 7 }, (_, i) => {
          const day = shiftDay(week, i);
          const from = Date.parse(atMidnight(day));
          const to = Date.parse(atMidnight(shiftDay(day, 1)));
          const entries = bookings.filter(
            (b) =>
              Date.parse(b.service_start) < to &&
              Date.parse(b.service_end) > from,
          );
          return (
            <section
              key={day}
              className="rounded-md border p-3"
              aria-labelledby={`calendar-${day}`}
            >
              <h2 id={`calendar-${day}`} className="mb-2 font-semibold">
                <time dateTime={day}>
                  {calendarLabel.format(new Date(`${day}T00:00:00Z`))}
                </time>
              </h2>
              {entries.length ? (
                <BookingList bookings={entries} />
              ) : (
                <p>No bookings on this page.</p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

export default function Administration() {
  const {
    booking,
    week,
    csrf,
    filters,
    accounts,
    bookings,
    detail,
    error,
    signIn,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const record = detail?.account;
  const available =
    record?.id === detail?.caller_id || record?.status === "deactivated"
      ? []
      : record?.status === "banned"
        ? ["lift_ban"]
        : record?.status === "suspended"
          ? ["reinstate", "ban"]
          : record?.is_admin
            ? ["remove_admin"]
            : record?.email_verified
              ? ["suspend", "ban", "grant_admin"]
              : ["suspend", "ban", "verify"];
  const items = booking ? bookings : accounts;
  const older =
    items.length === 50
      ? new URLSearchParams({
          ...filters,
          ...(week ? { week } : {}),
          before: items.at(-1)!.id,
        }).toString()
      : null;
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-5xl space-y-5 px-6 py-8"
    >
      <nav aria-label="Administration" className="flex flex-wrap gap-4">
        <Link className="underline" to="/admin/accounts">
          Accounts
        </Link>
        <Link className="underline" to="/admin/bookings">
          Booking queue
        </Link>
        <Link className="underline" to="/admin/bookings/calendar">
          Booking calendar
        </Link>
        <Link className="underline" to="/admin">
          Provider approvals
        </Link>
        <Link className="underline" to="/listing-review">
          Listing review
        </Link>
        <Link className="underline" to="/finance">
          Finance
        </Link>
        <Link className="underline" to="/admin/reports">
          Reports
        </Link>
        <Link className="underline" to="/admin/settings">
          Platform settings
        </Link>
        <Link className="underline" to="/staff/tickets">
          Support
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold">
        {record?.display_name ??
          (week
            ? "Administrator booking calendar"
            : booking
              ? "Administrator booking queue"
              : "Administrator accounts")}
      </h1>
      {(error ?? result?.error) && (
        <p className="notice" role="alert">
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
          <Form method="get" className="account-card account-form">
            <Filter
              name="status"
              label="Status"
              values={options(booking ? bookingStates : accountStates)}
              value={filters.status}
            />
            {booking ? (
              <>
                <Filter
                  name="kind"
                  label="Service type"
                  values={options(["property", "vehicle", "tour"])}
                  value={filters.kind}
                />
                {week ? (
                  <label className="field">
                    First day of week (Pakistan date)
                    <input
                      type="date"
                      name="week"
                      defaultValue={week}
                      required
                    />
                  </label>
                ) : (
                  <>
                    <label className="field">
                      Service window starts (Pakistan date)
                      <input
                        type="date"
                        name="from"
                        defaultValue={filters.from}
                      />
                    </label>
                    <label className="field">
                      Service window ends before (Pakistan date)
                      <input type="date" name="to" defaultValue={filters.to} />
                    </label>
                  </>
                )}
              </>
            ) : (
              <>
                <label className="field">
                  Name or email
                  <input name="q" maxLength={120} defaultValue={filters.q} />
                </label>
                <Filter
                  name="role"
                  label="Role"
                  values={options(["admin", "provider", "traveler"])}
                  value={filters.role}
                />
                <Filter
                  name="verified"
                  label="Email verification"
                  values={{ true: "Verified", false: "Unverified" }}
                  value={filters.verified}
                />
                <Filter
                  name="appeal_pending"
                  label="Account appeals"
                  values={{
                    true: "Awaiting review",
                    false: "No pending appeal",
                  }}
                  value={filters.appeal_pending}
                />
              </>
            )}
            <button>Apply filters</button>
          </Form>
          <section className="account-card space-y-3">
            {items.length === 0 && (
              <p>No matching {booking ? "bookings" : "accounts"}.</p>
            )}
            {booking ? (
              week ? (
                <BookingCalendar
                  week={week}
                  bookings={bookings}
                  filters={filters}
                />
              ) : (
                <BookingList bookings={bookings} />
              )
            ) : (
              <ul className="space-y-4">
                {accounts.map((a) => (
                  <li key={a.id}>
                    <Link
                      className="underline font-semibold"
                      to={`/admin/accounts/${a.id}`}
                    >
                      {a.display_name}
                    </Link>
                    <p>
                      {a.email} · {a.status} ·{" "}
                      {a.is_admin ? "Administrator" : "Account"} ·{" "}
                      {a.email_verified ? "Verified" : "Unverified"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {older && (
              <Link className="underline" to={`?${older}`}>
                Older records
              </Link>
            )}
          </section>
        </>
      )}
      {detail && record && (
        <>
          <section className="account-card space-y-3">
            <h2>Account details</h2>
            <p>
              {record.email} · {record.status} ·{" "}
              {record.email_verified ? "Email verified" : "Email unverified"}
            </p>
            <p>{record.is_admin ? "Administrator" : "Standard account"}</p>
            {record.suspended_until && (
              <p>
                Suspended until{" "}
                <time dateTime={record.suspended_until}>
                  {new Intl.DateTimeFormat("en-PK", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "Asia/Karachi",
                  }).format(new Date(record.suspended_until))}
                </time>{" "}
                PKT
              </p>
            )}
            <h3 className="font-semibold">Provider enrollments</h3>
            {detail.enrollments.length === 0 ? (
              <p>No provider enrollments.</p>
            ) : (
              <ul>
                {detail.enrollments.map((e) => (
                  <li key={e.id}>
                    {e.capability.replaceAll("_", " ")} ·{" "}
                    {e.status.replaceAll("_", " ")}
                  </li>
                ))}
              </ul>
            )}
            {detail.enrollments.length > 0 && (
              <Link className="underline" to="/admin">
                Open provider approvals
              </Link>
            )}
          </section>
          {detail.appeal && (
            <section className="account-card space-y-3">
              <h2>Account appeal</h2>
              <p className="whitespace-pre-wrap break-words">
                {detail.appeal.statement}
              </p>
              {detail.appeal.decision && (
                <p>
                  {detail.appeal.decision === "approved"
                    ? "Approved"
                    : "Declined"}{" "}
                  · {detail.appeal.review_reason}
                </p>
              )}
              {!detail.appeal.decision && !detail.appeal.reviewable && (
                <p>
                  This appeal is closed because the restriction ended or
                  changed.
                </p>
              )}
              {detail.appeal.reviewable && (
                <Form method="post" className="account-form">
                  <input type="hidden" name="csrf" value={csrf} />
                  <input type="hidden" name="action" value="review_appeal" />
                  <input type="hidden" name="appeal" value={detail.appeal.id} />
                  <label className="field">
                    Reason shown to the account holder
                    <textarea
                      name="reason"
                      minLength={3}
                      maxLength={800}
                      required
                    />
                  </label>
                  <label className="field">
                    Your current password
                    <input
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button name="decision" value="decline" disabled={busy}>
                      Decline appeal
                    </button>
                    <button name="decision" value="approve" disabled={busy}>
                      Approve and restore access
                    </button>
                  </div>
                </Form>
              )}
            </section>
          )}
          {available.length > 0 && (
            <section className="account-card space-y-3">
              <h2>Account actions</h2>
              {available.map((action) => (
                <details key={action}>
                  <summary>{actions[action]}</summary>
                  <Form method="post" className="account-form">
                    <input type="hidden" name="csrf" value={csrf} />
                    <label className="field">
                      Audit reason
                      <textarea
                        name="reason"
                        minLength={3}
                        maxLength={800}
                        required
                      />
                    </label>
                    {action === "suspend" && (
                      <label className="field">
                        Duration in hours
                        <input
                          name="duration_hours"
                          type="number"
                          min={1}
                          max={720}
                          step={1}
                        />
                        <span>
                          Leave blank to require manual reinstatement.
                        </span>
                      </label>
                    )}
                    {action === "ban" && (
                      <p>
                        Access stays blocked until an administrator lifts the
                        ban.
                      </p>
                    )}
                    {passwordActions.includes(action) && (
                      <label className="field">
                        Your current password
                        <input
                          name="password"
                          type="password"
                          autoComplete="current-password"
                          required
                        />
                      </label>
                    )}
                    <button name="action" value={action} disabled={busy}>
                      {actions[action]}
                    </button>
                  </Form>
                </details>
              ))}
            </section>
          )}
          <section className="account-card">
            <h2>Account history</h2>
            {detail.audit.length === 0 ? (
              <p>No account changes recorded.</p>
            ) : (
              <ol className="space-y-2">
                {detail.audit.map((entry, i) => (
                  <li key={i}>
                    <strong>{entry.action.replaceAll("_", " ")}</strong> ·{" "}
                    {date.format(new Date(entry.created_at))} PKT
                    <p>{entry.reason}</p>
                    {entry.actor_id && (
                      <p>
                        Actor{" "}
                        <Link
                          className="underline"
                          to={`/admin/accounts/${entry.actor_id}`}
                        >
                          {entry.actor_id}
                        </Link>
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </main>
  );
}
