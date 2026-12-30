import { bookingActions as labels, bookingLink } from "../lib/booking-links";
import { BookingRows } from "../components/booking-rows";
import { Arrow } from "../components/brand";
import { rangeLabel } from "../components/availability";
import { dateValue, localTime } from "../lib/local-time";
import { useEffect, useState } from "react";
import {
  Form,
  Link,
  useActionData,
  useLoaderData,
  useNavigation,
  type MetaFunction,
} from "react-router";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { loader, action } from "../lib/bookings.server";
import styles from "../styles/booking.css?url";

export { loader, action };
export const headers = () => ({ "Cache-Control": "no-store" });
export const links = () => [{ rel: "stylesheet", href: styles }];
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  {
    title:
      (data?.voucher
        ? "Booking voucher"
        : data?.quote
          ? "Checkout"
          : data?.booking
            ? "Booking details"
            : data?.provider
              ? "Provider bookings"
              : "My bookings") + " · FindoTrip",
  },
];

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
        Hold expires at <time dateTime={expires}>{localTime(expires)}</time>.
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
    inboxUnavailable,
    csrf,
    key,
    error,
    signIn,
    provider,
    area,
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
        className="mx-auto max-w-3xl space-y-4 px-6 py-10 booking-voucher"
      >
        <Link
          className="back-link print:hidden"
          to={bookingLink(booking.id, area)}
        >
          <Arrow back /> Back to booking
        </Link>
        <h1 className="text-3xl font-semibold">Booking voucher</h1>
        {valid ? (
          <section className="account-card voucher-details">
            <div className="section-heading">
              <h2>{booking.title}</h2>
              <span className="state-label" data-state={booking.status}>
                {booking.status}
              </span>
            </div>
            <p>
              Confirmation reference <bdi>{booking.id}</bdi>
            </p>
            <div className="service-interval">
              <div>
                <span>
                  {booking.details.kind === "property"
                    ? "Check-in"
                    : booking.details.kind === "vehicle"
                      ? "Pickup"
                      : "Departure"}
                </span>
                <strong>{rangeLabel(booking.snapshot.start)}</strong>
              </div>
              <div>
                <span>
                  {booking.details.kind === "property"
                    ? "Check-out"
                    : booking.details.kind === "vehicle"
                      ? "Return"
                      : "Finish"}
                </span>
                <strong>{rangeLabel(booking.snapshot.end)}</strong>
              </div>
            </div>
            <p>Service timezone · {booking.snapshot.timezone}</p>
            {booking.snapshot.promotion && (
              <p>
                Promotion {booking.snapshot.promotion.code} saved{" "}
                {amount(booking.snapshot.promotion.discount_minor)}.
              </p>
            )}
            <p>{contact}</p>
            <p>
              Booking total{" "}
              <strong>{amount(booking.snapshot.total_minor)}</strong>
            </p>
            <p className="print-only">
              FindoTrip · Present this reference to your provider. For payment
              records, open Payment and refunds in your booking.
            </p>
            <Link
              className="underline print:hidden"
              to={bookingLink(booking.id, area, "payment")}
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
      {booking && (
        <Link
          className="back-link"
          to={
            area === "admin"
              ? "/admin/bookings"
              : area === "provider"
                ? "/bookings?provider=true"
                : "/bookings"
          }
        >
          <Arrow back />{" "}
          {area === "admin"
            ? "Booking queue"
            : area === "provider"
              ? "Provider bookings"
              : "My bookings"}
        </Link>
      )}
      {quote && (
        <Link className="back-link" to={"/quotes/" + quote.id}>
          <Arrow back /> Price quote
        </Link>
      )}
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
            {rangeLabel(quote.snapshot.start)} to{" "}
            {rangeLabel(quote.snapshot.end)} ·{" "}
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
        <div className="booking-detail">
          <section className="account-card space-y-2">
            <p>
              <strong className="state-label" data-state={booking.status}>
                {booking.status.replaceAll("_", " ")}
              </strong>{" "}
              · {amount(booking.snapshot.total_minor)}
            </p>
            <p>
              {rangeLabel(booking.snapshot.start)} to{" "}
              {rangeLabel(booking.snapshot.end)} · {booking.snapshot.timezone}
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
            <Link
              className="underline"
              to={bookingLink(booking.id, area, "payment")}
            >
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
                  to={bookingLink(booking.id, area, "voucher")}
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
          <section className="account-card booking-timeline">
            <h2>Booking history</h2>
            <ol>
              {booking.history.map((e, i) => (
                <li key={i}>
                  {e.status.replaceAll("_", " ")} ·{" "}
                  <time dateTime={e.created_at}>{localTime(e.created_at)}</time>
                  {e.reason ? ` · ${e.reason}` : ""}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
      {!error && !booking && !quote && (
        <>
          <Form
            method="get"
            key={[provider, status, from, to].join("/")}
            className="account-card account-form"
          >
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
              From (Pakistan time)
              <input type="date" name="from" defaultValue={dateValue(from)} />
            </label>
            <label className="field">
              To (exclusive)
              <input type="date" name="to" defaultValue={dateValue(to)} />
            </label>
            <button>Filter service dates</button>
          </Form>

          {bookings.length ? (
            <section className="account-card">
              <h2>{provider ? "Your service bookings" : "Booking history"}</h2>
              <BookingRows
                area={provider ? "provider" : undefined}
                rows={bookings}
                showTime
              />
            </section>
          ) : (
            <section className="account-card empty-state">
              <h2>No bookings in this view.</h2>
              {from || to || status ? (
                <Link
                  className="text-link"
                  to={provider ? "/bookings?provider=true" : "/bookings"}
                >
                  Clear filters
                </Link>
              ) : (
                <Link
                  className="text-link"
                  to={provider ? "/manage" : "/catalog"}
                >
                  {provider ? "Manage listings" : "Explore the catalog"}
                </Link>
              )}
            </section>
          )}
          {bookings.length === 50 && (
            <Link
              className="underline"
              to={`?provider=${provider}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&status=${encodeURIComponent(status)}&before=${bookings.at(-1)?.id}`}
            >
              Older bookings
            </Link>
          )}
          {inboxUnavailable && (
            <p role="status" className="notice">
              Recent notifications are temporarily unavailable. Refresh to
              retry.
            </p>
          )}
          {notifications.length > 0 && (
            <section className="account-card">
              <h2 className="text-xl font-semibold">Recent notifications</h2>
              <ul>
                {notifications.map((n, i) => (
                  <li key={i}>
                    <Link
                      className="underline"
                      to={bookingLink(
                        n.booking_id,
                        provider ? "provider" : undefined,
                      )}
                    >
                      {n.status.replaceAll("_", " ")}
                    </Link>{" "}
                    ·{" "}
                    <time dateTime={n.created_at}>
                      {localTime(n.created_at)}
                    </time>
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
