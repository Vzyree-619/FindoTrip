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
const accountStates = ["active", "suspended", "deactivated"];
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
  verify: "Record manual email verification",
  grant_admin: "Grant administrator role",
  remove_admin: "Remove administrator role",
};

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

export async function loader({ request, params }: LoaderFunctionArgs) {
  const booking = isBooking(request),
    q = new URL(request.url).searchParams;
  const base = {
    booking,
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
    if (booking) {
      for (const k of ["from", "to"]) {
        const value = forwarded.get(k);
        if (value && /^\d{4}-\d{2}-\d{2}$/.test(value))
          forwarded.set(k, `${value}T00:00:00+05:00`);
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
    if (!Object.hasOwn(actions, action))
      return data({ error: errorText(422) }, { status: 422 });
    const payload = {
      action,
      reason: f.get("reason"),
      ...(["grant_admin", "remove_admin"].includes(action)
        ? { password: f.get("password") }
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

export default function Administration() {
  const { booking, csrf, filters, accounts, bookings, detail, error, signIn } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const record = detail?.account;
  const available =
    record?.id === detail?.caller_id || record?.status === "deactivated"
      ? []
      : record?.status === "suspended"
        ? ["reinstate"]
        : record?.is_admin
          ? ["remove_admin"]
          : record?.email_verified
            ? ["suspend", "grant_admin"]
            : ["suspend", "verify"];
  const items = booking ? bookings : accounts;
  const older =
    items.length === 50
      ? new URLSearchParams({ ...filters, before: items.at(-1)!.id }).toString()
      : null;
  return (
    <main id="main" className="mx-auto max-w-5xl space-y-5 px-6 py-8">
      <nav aria-label="Administration" className="flex flex-wrap gap-4">
        <Link className="underline" to="/admin/accounts">
          Accounts
        </Link>
        <Link className="underline" to="/admin/bookings">
          Booking queue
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
        <Link className="underline" to="/staff/tickets">
          Support
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold">
        {record?.display_name ??
          (booking ? "Administrator booking queue" : "Administrator accounts")}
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
                <label className="field">
                  Service window starts (Pakistan date)
                  <input type="date" name="from" defaultValue={filters.from} />
                </label>
                <label className="field">
                  Service window ends before (Pakistan date)
                  <input type="date" name="to" defaultValue={filters.to} />
                </label>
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
              </>
            )}
            <button>Apply filters</button>
          </Form>
          <section className="account-card space-y-3">
            {items.length === 0 && (
              <p>No matching {booking ? "bookings" : "accounts"}.</p>
            )}
            {booking ? (
              <ul className="space-y-4">
                {bookings.map((b) => (
                  <li key={b.id}>
                    <Link
                      className="underline font-semibold"
                      to={`/bookings/${b.id}`}
                    >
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
                    {["grant_admin", "remove_admin"].includes(action) && (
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
