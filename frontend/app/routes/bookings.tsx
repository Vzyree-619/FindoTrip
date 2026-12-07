import { useEffect, useState } from "react";
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { useFeedbackFocus } from "../lib/feedback-focus";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Bookings · FindoTrip" }];

const errorMessages: Record<string, string> = {
  BOOKING_HOLDS_PAUSED:
    "New booking holds are temporarily paused. Please try again later.",
  PROMOTION_UNAVAILABLE:
    "This promotion is no longer available. Request a new quote.",
  QUOTE_CHANGED:
    "The quote has changed. Check availability and request a new quote.",
  QUOTE_EXPIRED: "This quote has expired. Request a new quote.",
  QUOTE_USED:
    "This quote already has a booking. Open your bookings to find it.",
  HOLD_EXPIRED: "Your hold expired. Request a new quote to try again.",
  INVENTORY_UNAVAILABLE: "The requested capacity is no longer available.",
  IDEMPOTENCY_MISMATCH:
    "This request key was already used. Open your bookings before trying again.",
  LISTING_UNAVAILABLE: "The listing is no longer available.",
};

function errorText(status: number, body: unknown) {
  const code =
    (body as { error?: { code?: string } } | null)?.error?.code ?? "";
  return (
    errorMessages[code] ??
    (
      {
        401: "Sign in to manage your bookings.",
        403: "This action is unavailable to your account or booking state.",
        404: "This booking or quote could not be found.",
        409: "The booking changed. Reload to see the latest state.",
        410: "The hold or quote has expired.",
        422: "Check the dates, names, quantities, and any required reason.",
      } as Record<number, string>
    )[status] ??
    "The booking service is unavailable. Try again."
  );
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const q = new URL(request.url).searchParams;
  const state = {
    quote: null as S["QuoteDto"] | null,
    kind: null as string | null,
    vehiclePolicy: null as S["Vehicle"] | null,
    booking: null as S["Booking"] | null,
    bookings: [] as S["BookingSummary"][],
    notifications: [] as S["Notification"][],
    error: null as string | null,
    signIn: false,
    csrf: csrfCookie(request),
    key: crypto.randomUUID(),
    provider: q.get("provider") === "true",
    status: q.get("status") ?? "",
    voucher: new URL(request.url).pathname.endsWith("/voucher"),
    from: q.get("from") ?? "",
    to: q.get("to") ?? "",
  };
  try {
    const endpoint = params.quoteId
      ? `/quotes/${encodeURIComponent(params.quoteId)}`
      : params.id
        ? `/bookings/${encodeURIComponent(params.id)}`
        : `/bookings?${q}`;
    const { response, body } = await identityRequest(
      request,
      "/api/v1" + endpoint,
    );
    if (!response.ok)
      return data(
        {
          ...state,
          error: errorText(response.status, body),
          signIn: response.status === 401,
        },
        { status: response.status },
      );
    if (params.quoteId) {
      state.quote = (body as S["QuoteResponse"]).data;
      const listing = await identityRequest(
        request,
        `/api/v1/catalog/${encodeURIComponent(state.quote.snapshot.listing_id)}`,
      );
      if (!listing.response.ok)
        return data(
          { ...state, error: errorText(listing.response.status, listing.body) },
          { status: listing.response.status },
        );
      const catalogListing = (listing.body as S["ListingResponse"]).data;
      state.kind = catalogListing.kind;
      state.vehiclePolicy = catalogListing.vehicle ?? null;
    } else if (params.id) {
      state.booking = (body as S["BookingResponse"]).data;
    } else {
      state.bookings = (body as S["BookingsResponse"]).data;
      const inbox = await identityRequest(
        request,
        "/api/v1/booking-notifications",
      );
      if (inbox.response.ok)
        state.notifications = (inbox.body as S["NotificationResponse"]).data;
    }
    return data(state);
  } catch {
    return data({ ...state, error: errorText(503, null) }, { status: 503 });
  }
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin()) {
    return data({ error: "Security check failed." }, { status: 403 });
  }
  try {
    const f = await readIdentityForm(request, 8192);
    const idempotency_key = f.get("key");
    const kind = f.get("kind");
    const name = f.get("name")?.trim();
    const count = Number(f.get("count"));
    const details =
      kind === "property"
        ? { kind, guest_name: name, guests: count }
        : kind === "vehicle"
          ? { kind, driver_name: name, passengers: count }
          : { kind, lead_name: name, participants: count };
    const endpoint = params.quoteId
      ? "/api/v1/bookings"
      : `/api/v1/bookings/${encodeURIComponent(params.id ?? "")}/actions`;
    const input = params.quoteId
      ? { quote_id: params.quoteId, idempotency_key, details }
      : {
          idempotency_key,
          action: f.get("action"),
          reason: f.get("reason")?.trim() || null,
        };
    const { response, body } = await identityRequest(
      request,
      endpoint,
      "POST",
      input,
      false,
      f.get("csrf") ?? "",
    );
    if (!response.ok)
      return data(
        { error: errorText(response.status, body) },
        { status: response.status },
      );
    return redirect(
      `/bookings/${encodeURIComponent((body as S["BookingResponse"]).data.id)}`,
    );
  } catch {
    return data({ error: errorText(503, null) }, { status: 503 });
  }
}

function Countdown({ expires }: { expires: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const update = () =>
      setRemaining(
        Math.max(0, Math.ceil((Date.parse(expires) - Date.now()) / 1000)),
      );
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [expires]);
  if (remaining === null)
    return (
      <p>
        Hold expires at <time dateTime={expires}>{expires}</time>.
      </p>
    );
  return (
    <p>
      {remaining === 0
        ? "Hold expired"
        : `Hold time remaining ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`}
    </p>
  );
}

const labels: Record<S["BookingAction"], string> = {
  submit: "Request booking",
  accept: "Accept booking",
  reject: "Reject request",
  cancel: "Cancel booking",
  complete: "Mark completed",
  no_show: "Record no-show",
  admin_cancel: "Cancel as administrator",
  admin_confirm: "Confirm as administrator",
  report_offline_payment: "Record payment received offline",
};

function amount(minor: string | null | undefined) {
  if (minor == null) return "";
  return `PKR ${BigInt(minor) / 100n}.${(BigInt(minor) % 100n).toString().padStart(2, "0")}`;
}

export default function Bookings() {
  const {
    booking,
    quote,
    kind,
    vehiclePolicy,
    bookings,
    notifications,
    csrf,
    key,
    error,
    signIn,
    provider,
    from,
    to,
    status,
    voucher,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const busy = useNavigation().state !== "idle";
  const detail = booking?.details;
  const contact =
    detail &&
    ("guest_name" in detail
      ? `${detail.guest_name} · ${detail.guests} guests`
      : "driver_name" in detail
        ? `${detail.driver_name} · ${detail.passengers} passengers`
        : `${detail.lead_name} · ${detail.participants} participants`);
  if (voucher && booking) {
    const valid = ["confirmed", "completed"].includes(booking.status);
    return (
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-3xl space-y-4 px-6 py-10"
      >
        <Link className="underline print:hidden" to={`/bookings/${booking.id}`}>
          Back to booking
        </Link>
        <h1 className="text-3xl font-semibold">Booking voucher</h1>
        {valid ? (
          <section className="account-card space-y-2">
            <h2 className="text-xl font-semibold">{booking.title}</h2>
            <p>Confirmation reference {booking.id}</p>
            <p>
              {booking.snapshot.start} to {booking.snapshot.end} ·{" "}
              {booking.snapshot.timezone}
            </p>
            {booking.snapshot.promotion && (
              <p>
                Promotion {booking.snapshot.promotion.code} saved{" "}
                {amount(booking.snapshot.promotion.discount_minor)}.
              </p>
            )}
            <p>{contact}</p>
            <p>Booking total {amount(booking.snapshot.total_minor)}</p>
            <Link
              className="underline print:hidden"
              to={`/bookings/${booking.id}/payment`}
            >
              Payment receipt
            </Link>
          </section>
        ) : (
          <p role="alert">
            A voucher is available for confirmed or completed bookings.
          </p>
        )}
        {valid && (
          <button
            className="print:hidden"
            type="button"
            onClick={() => window.print()}
          >
            Print voucher
          </button>
        )}
      </main>
    );
  }
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-4xl space-y-5 px-6 py-10"
    >
      <nav className="flex flex-wrap gap-4">
        <Link className="underline" to="/catalog">
          Explore
        </Link>
        <Link className="underline" to="/bookings">
          My bookings
        </Link>
        <Link className="underline" to="/bookings?provider=true">
          Provider bookings
        </Link>
        <Link className="underline" to="/finance">
          Provider finance
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold">
        {booking?.title ??
          (quote ? "Checkout" : provider ? "Provider bookings" : "My bookings")}
      </h1>
      {(error || result?.error) && (
        <p ref={feedback} tabIndex={-1} role="alert" className="notice">
          {error || result?.error}
        </p>
      )}
      {signIn && (
        <Link className="underline" to="/login">
          Sign in
        </Link>
      )}
      {!error && quote && kind && (
        <section className="account-card space-y-3">
          <p>
            {quote.snapshot.start} to {quote.snapshot.end} ·{" "}
            {amount(quote.snapshot.total_minor)}
          </p>
          {quote.snapshot.promotion && (
            <p>
              Promotion {quote.snapshot.promotion.code} saves{" "}
              {amount(quote.snapshot.promotion.discount_minor)}.
            </p>
          )}
          <p>Payment options open after provider acceptance.</p>
          {kind === "vehicle" && vehiclePolicy && (
            <div>
              <h2>Rental requirements</h2>
              <p>Insurance: {vehiclePolicy.insurance_policy}</p>
              <p>Driver licence: {vehiclePolicy.license_requirement}</p>
            </div>
          )}
          {quote.configuration_changed ? (
            <p role="alert">
              Pricing or inventory changed.{" "}
              <Link
                to={`/availability/${quote.snapshot.listing_id}`}
                className="underline"
              >
                Get a new quote
              </Link>
              .
            </p>
          ) : (
            <Form method="post" className="account-form">
              <input type="hidden" name="csrf" value={csrf} />
              <input type="hidden" name="key" value={key} />
              <input type="hidden" name="kind" value={kind} />
              <label className="field">
                {kind === "property"
                  ? "Lead guest name"
                  : kind === "vehicle"
                    ? "Driver name"
                    : "Group leader name"}
                <input name="name" required maxLength={120} />
              </label>
              <label className="field">
                {kind === "property"
                  ? "Guests"
                  : kind === "vehicle"
                    ? "Passengers"
                    : "Participants"}
                <input
                  name="count"
                  type="number"
                  min="1"
                  max="1000"
                  required
                  defaultValue={quote.snapshot.quantity}
                />
              </label>
              <button disabled={busy}>Hold availability</button>
            </Form>
          )}
        </section>
      )}
      {!error && booking && (
        <>
          <section className="account-card space-y-2">
            <p>
              <strong>{booking.status.replaceAll("_", " ")}</strong> ·{" "}
              {amount(booking.snapshot.total_minor)}
            </p>
            <p>
              {booking.snapshot.start} to {booking.snapshot.end} ·{" "}
              {booking.snapshot.timezone}
            </p>
            <p>{contact}</p>
            <p>
              {booking.payment_state === "offline_reported"
                ? "Provider reported receiving payment offline"
                : "See payment status"}
            </p>
            {!["held", "expired"].includes(booking.status) &&
              booking.history.some((e) => e.status === "requested") && (
                <Form method="post" action="/chat" className="account-form">
                  <input type="hidden" name="csrf" value={csrf} />
                  <input type="hidden" name="booking" value={booking.id} />
                  <button name="intent" value="open">
                    Open booking messages
                  </button>
                </Form>
              )}
            <p>
              <Link className="underline" to={`/tickets?booking=${booking.id}`}>
                Open a support ticket
              </Link>
            </p>
            <Link className="underline" to={`/bookings/${booking.id}/payment`}>
              Payment and refunds
            </Link>
            {booking.status === "held" && (
              <Countdown expires={booking.hold_expires_at} />
            )}
            {booking.status === "confirmed" && (
              <p>The provider has confirmed your booking.</p>
            )}
            {["confirmed", "completed"].includes(booking.status) && (
              <p>
                <Link
                  className="underline"
                  to={`/bookings/${booking.id}/voucher`}
                >
                  Booking voucher
                </Link>
                {" · "}
                <a
                  className="underline"
                  href={"/bookings/" + booking.id + "/calendar.ics"}
                >
                  Download calendar event
                </a>
              </p>
            )}
            <p>
              For confirmed bookings, cancel at least{" "}
              {booking.policy.free_before_hours} hours before service for full
              refund entitlement.
            </p>
            {booking.policy.listing_terms && (
              <p>Listing terms: {booking.policy.listing_terms}</p>
            )}
            {booking.refund && (
              <p>
                Refund entitlement {amount(booking.refund.entitlement_minor)} ·{" "}
                {booking.refund.status.replaceAll("_", " ")}
              </p>
            )}
          </section>
          {booking.actions.length > 0 && (
            <Form method="post" className="account-card account-form">
              <input type="hidden" name="csrf" value={csrf} />
              <input type="hidden" name="key" value={key} />
              <label className="field">
                Action
                <select name="action">
                  {booking.actions.map((a) => (
                    <option value={a} key={a}>
                      {labels[a]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Reason or payment reference (required for rejection, payment
                report, and administrator overrides)
                <input name="reason" maxLength={400} />
              </label>
              <button disabled={busy}>Apply action</button>
            </Form>
          )}
          <section className="account-card space-y-2">
            <h2 className="text-xl font-semibold">Booking history</h2>
            <ol>
              {booking.history.map((e, i) => (
                <li key={i}>
                  {e.status.replaceAll("_", " ")} ·{" "}
                  <time dateTime={e.created_at}>{e.created_at}</time>
                  {e.reason ? ` · ${e.reason}` : ""}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
      {!error && !booking && !quote && (
        <>
          <Form method="get" className="account-card account-form">
            <input type="hidden" name="provider" value={String(provider)} />
            <label className="field">
              Booking status
              <select name="status" defaultValue={status}>
                <option value="">All statuses</option>
                {[
                  "held",
                  "requested",
                  "confirmed",
                  "rejected",
                  "cancelled",
                  "expired",
                  "completed",
                  "no_show",
                ].map((v) => (
                  <option key={v} value={v}>
                    {v.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              From (RFC3339 with time zone)
              <input
                name="from"
                defaultValue={from}
                placeholder="2026-12-01T00:00:00+05:00"
              />
            </label>
            <label className="field">
              To (exclusive)
              <input
                name="to"
                defaultValue={to}
                placeholder="2026-12-31T00:00:00+05:00"
              />
            </label>
            <button>Filter service dates</button>
          </Form>

          <ul className="space-y-3">
            {bookings.map((b) => (
              <li className="account-card" key={b.id}>
                <Link className="underline" to={`/bookings/${b.id}`}>
                  {b.title}
                </Link>
                <p>
                  {b.status.replaceAll("_", " ")} · {b.service_start} to{" "}
                  {b.service_end}
                </p>
              </li>
            ))}
          </ul>
          {bookings.length === 0 && <p>No bookings in this view.</p>}
          {bookings.length === 50 && (
            <Link
              className="underline"
              to={`?provider=${provider}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&status=${encodeURIComponent(status)}&before=${bookings.at(-1)?.id}`}
            >
              Older bookings
            </Link>
          )}
          {notifications.length > 0 && (
            <section className="account-card">
              <h2 className="text-xl font-semibold">Recent notifications</h2>
              <ul>
                {notifications.map((n, i) => (
                  <li key={i}>
                    <Link
                      className="underline"
                      to={`/bookings/${n.booking_id}`}
                    >
                      {n.status.replaceAll("_", " ")}
                    </Link>{" "}
                    · {n.created_at}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
