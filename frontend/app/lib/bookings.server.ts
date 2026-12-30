import {
  data,
  redirect,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { bookingActions, bookingArea, bookingLink } from "./booking-links";
import { dayBoundary } from "./local-time";
import { actionClient, apiFailure, serverClient } from "./client.server";
import { csrfCookie, publicOrigin, readIdentityForm } from "./identity.server";

type S = components["schemas"];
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

function errorText(status: number, code: string) {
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
  const filters = new URLSearchParams(q);
  for (const key of ["from", "to"]) {
    const value = filters.get(key);
    if (value) filters.set(key, dayBoundary(value));
  }
  const state = {
    quote: null as S["QuoteDto"] | null,
    kind: null as string | null,
    vehiclePolicy: null as S["Vehicle"] | null,
    booking: null as S["Booking"] | null,
    bookings: [] as S["BookingSummary"][],
    notifications: [] as S["Notification"][],
    inboxUnavailable: false,
    error: null as string | null,
    signIn: false,
    csrf: csrfCookie(request),
    key: crypto.randomUUID(),
    area: bookingArea(new URL(request.url).search),
    provider: q.get("provider") === "true",
    status: q.get("status") ?? "",
    voucher: new URL(request.url).pathname
      .toLowerCase()
      .replace(/\/+$/, "")
      .endsWith("/voucher"),
    from: q.get("from") ?? "",
    to: q.get("to") ?? "",
  };

  const client = serverClient(request);
  try {
    if (params.quoteId) {
      state.quote = (await client.quote(params.quoteId)).data;
      const listing = (
        await serverClient().listing(state.quote.snapshot.listing_id)
      ).data;
      state.kind = listing.kind;
      state.vehiclePolicy = listing.vehicle ?? null;
    } else if (params.id) {
      state.booking = (await client.booking(params.id)).data;
    } else {
      const [page, inbox] = await Promise.all([
        client.bookings(filters.toString()),
        client.bookingNotifications().catch(() => null),
      ]);
      state.bookings = page.data;
      state.notifications = inbox?.data ?? [];
      state.inboxUnavailable = !inbox;
    }
    return data(state);
  } catch (error) {
    const { status, code } = apiFailure(error);
    return data(
      { ...state, error: errorText(status, code), signIn: status === 401 },
      { status },
    );
  }
}

function validAction(value: string | null): value is S["BookingAction"] {
  return !!value && Object.hasOwn(bookingActions, value);
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  let fields: URLSearchParams;
  try {
    fields = await readIdentityForm(request, 8192);
  } catch {
    return data({ error: "Form too large or invalid." }, { status: 413 });
  }
  const client = actionClient(request, fields.get("csrf"));
  const idempotency_key = fields.get("key") ?? "";
  const invalid = () =>
    data(
      { error: "Check your booking details and try again." },
      { status: 422 },
    );
  try {
    let booking: S["BookingResponse"];
    if (params.quoteId) {
      const kind = fields.get("kind");
      if (kind !== "property" && kind !== "vehicle" && kind !== "tour")
        return invalid();
      const name = fields.get("name")?.trim() ?? "";
      const count = Number(fields.get("count"));
      const details: S["Details"] =
        kind === "property"
          ? { kind, guest_name: name, guests: count }
          : kind === "vehicle"
            ? { kind, driver_name: name, passengers: count }
            : { kind, lead_name: name, participants: count };
      booking = await client.createHold({
        quote_id: params.quoteId,
        idempotency_key,
        details,
      });
    } else {
      const action = fields.get("action");
      if (!params.id || !validAction(action)) return invalid();
      booking = await client.changeBooking(params.id, {
        action,
        idempotency_key,
        reason: fields.get("reason")?.trim() || null,
      });
    }
    return redirect(
      bookingLink(booking.data.id, bookingArea(new URL(request.url).search)),
    );
  } catch (error) {
    const { status, code } = apiFailure(error);
    return data({ error: errorText(status, code) }, { status });
  }
}
