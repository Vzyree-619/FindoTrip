import type { components } from "../schema.d.ts";
import {
  object,
  envelope,
  list,
  count,
  timestamp,
  minor,
  counts,
  strings,
  optionalText,
  calendarDate,
} from "./common.ts";
type Schemas = components["schemas"];
export function isListing(value: unknown): value is Schemas["ListingResponse"] {
  return envelope(value) && listingData(value.data);
}
function listingData(v: Record<string, unknown>) {
  return (
    [
      "id",
      "owner_id",
      "kind",
      "title",
      "description",
      "city",
      "country",
      "currency",
      "rate_minor",
      "status",
    ].every((k) => typeof v[k] === "string") &&
    count(v.revision) &&
    minor(v.rate_minor) &&
    typeof v.published === "boolean" &&
    typeof v.featured === "boolean" &&
    Array.isArray(v.amenities) &&
    Array.isArray(v.media_ids) &&
    v.media_ids.every((id) => typeof id === "string") &&
    Array.isArray(v.history) &&
    (v.property === null || object(v.property)) &&
    (v.vehicle === null || object(v.vehicle)) &&
    (v.tour === null || object(v.tour))
  );
}
export function isListings(
  value: unknown,
): value is Schemas["ListingsResponse"] {
  return (
    envelope(value) &&
    Array.isArray(value.data.items) &&
    value.data.items.every((v) => object(v) && listingData(v)) &&
    ["total", "page", "per_page"].every((k) => count(value.data[k])) &&
    typeof value.data.has_more === "boolean"
  );
}
function mediaData(v: Record<string, unknown>) {
  return (
    ["id", "purpose", "content_type", "status"].every(
      (k) => typeof v[k] === "string",
    ) && typeof v.size === "number"
  );
}
export function isMedia(value: unknown): value is Schemas["MediaResponse"] {
  return envelope(value) && mediaData(value.data);
}
export function isMediaList(
  value: unknown,
): value is Schemas["MediaListResponse"] {
  return list(value) && value.data.every(mediaData);
}
export function isProvider(
  value: unknown,
): value is Schemas["ProviderResponse"] {
  return (
    envelope(value) &&
    typeof value.data.id === "string" &&
    typeof value.data.display_name === "string" &&
    Array.isArray(value.data.capabilities) &&
    value.data.capabilities.every((v) => typeof v === "string")
  );
}

function availabilityData(v: Record<string, unknown>) {
  return (
    [
      "listing_id",
      "state",
      "resource_id",
      "start",
      "end",
      "timezone",
      "currency",
    ].every((k) => typeof v[k] === "string") &&
    typeof v.state === "string" &&
    ["available", "not_configured", "blocked", "sold_out"].includes(v.state) &&
    counts(v, [
      "listing_revision",
      "quantity",
      "configuration_version",
      "available_units",
    ]) &&
    Array.isArray(v.lines) &&
    v.lines.every(
      (line) =>
        object(line) &&
        calendarDate(line.date) &&
        typeof line.resource_id === "string" &&
        counts(line, [
          "quantity",
          "multiplier_bps",
          "tax_bps",
          "discount_bps",
        ]) &&
        [
          "base_minor",
          "multiplied_minor",
          "tax_minor",
          "tax_basis_minor",
          "fee_minor",
          "discount_minor",
          "total_minor",
        ].every((key) => minor(line[key])),
    ) &&
    (v.state === "available"
      ? minor(v.total_minor) &&
        count(v.quantity) &&
        v.quantity > 0 &&
        ((calendarDate(v.start) && calendarDate(v.end)) ||
          (timestamp(v.start) && timestamp(v.end))) &&
        Date.parse(v.start) < Date.parse(v.end)
      : v.total_minor == null) &&
    (v.promotion == null ||
      (object(v.promotion) &&
        typeof v.promotion.code === "string" &&
        minor(v.promotion.discount_minor) &&
        minor(v.promotion.original_total_minor)))
  );
}
export function isAvailability(
  v: unknown,
): v is Schemas["AvailabilityResponse"] {
  return envelope(v) && availabilityData(v.data);
}
export function isCalendar(v: unknown): v is Schemas["CalendarResponse"] {
  return list(v) && v.data.every(availabilityData);
}
export function isInventory(v: unknown): v is Schemas["ConfigResponse"] {
  return (
    envelope(v) &&
    typeof v.data.version === "number" &&
    object(v.data.listing) &&
    listingData(v.data.listing) &&
    (v.data.configuration === null || object(v.data.configuration))
  );
}
export function isQuote(v: unknown): v is Schemas["QuoteResponse"] {
  return (
    envelope(v) &&
    typeof v.data.id === "string" &&
    timestamp(v.data.expires_at) &&
    counts(v.data, [
      "configuration_version",
      "current_configuration_version",
    ]) &&
    typeof v.data.configuration_changed === "boolean" &&
    object(v.data.snapshot) &&
    v.data.snapshot.state === "available" &&
    availabilityData(v.data.snapshot)
  );
}
function hasDetails(v: unknown) {
  if (!object(v)) return false;
  switch (v.kind) {
    case "property":
      return typeof v.guest_name === "string" && count(v.guests);
    case "vehicle":
      return typeof v.driver_name === "string" && count(v.passengers);
    case "tour":
      return typeof v.lead_name === "string" && count(v.participants);
    default:
      return false;
  }
}
export function isBooking(v: unknown): v is Schemas["BookingResponse"] {
  if (!envelope(v)) return false;
  const d = v.data;
  return (
    strings(d, ["id", "title", "status", "payment_state"]) &&
    [d.hold_expires_at, d.service_start, d.service_end, d.created_at].every(
      timestamp,
    ) &&
    hasDetails(d.details) &&
    object(d.policy) &&
    count(d.policy.free_before_hours) &&
    typeof d.policy.listing_terms === "string" &&
    Array.isArray(d.actions) &&
    d.actions.every((a) => typeof a === "string") &&
    Array.isArray(d.history) &&
    d.history.every(
      (e) =>
        object(e) &&
        timestamp(e.created_at) &&
        typeof e.status === "string" &&
        optionalText(e.reason),
    ) &&
    (d.refund == null ||
      (object(d.refund) &&
        minor(d.refund.entitlement_minor) &&
        typeof d.refund.status === "string")) &&
    object(d.snapshot) &&
    d.snapshot.state === "available" &&
    availabilityData(d.snapshot)
  );
}
export function bookingSummary(row: unknown): row is Schemas["BookingSummary"] {
  return (
    object(row) &&
    ["id", "title", "kind", "status"].every(
      (key) => typeof row[key] === "string",
    ) &&
    ["service_start", "service_end"].every((key) => timestamp(row[key]))
  );
}
export function isBookings(v: unknown): v is Schemas["BookingsResponse"] {
  return list(v) && v.data.every(bookingSummary);
}
export function isBookingNotifications(
  v: unknown,
): v is Schemas["NotificationResponse"] {
  return (
    list(v) &&
    v.data.every(
      (row) =>
        timestamp(row.created_at) &&
        ["booking_id", "status"].every((key) => typeof row[key] === "string"),
    )
  );
}
export function isPayment(v: unknown): v is Schemas["PaymentResponse"] {
  if (!envelope(v)) return false;
  const { payment, refunds, admin, may_pay, card_available } = v.data;
  return (
    [card_available, may_pay, admin].every(
      (value) => typeof value === "boolean",
    ) &&
    Array.isArray(refunds) &&
    refunds.every(
      (r) =>
        object(r) &&
        strings(r, ["id", "state"]) &&
        minor(r.amount_minor) &&
        optionalText(r.offline_evidence),
    ) &&
    (payment === null ||
      (object(payment) &&
        strings(payment, ["method", "state", "currency"]) &&
        minor(payment.gross_minor) &&
        count(payment.commission_bps) &&
        optionalText(payment.checkout_url) &&
        optionalText(payment.offline_reference)))
  );
}

export function isStatement(v: unknown): v is Schemas["StatementResponse"] {
  if (!envelope(v)) return false;
  const d = v.data;
  return (
    minor(d.available_minor) &&
    minor(d.reserved_minor) &&
    typeof d.currency === "string" &&
    typeof d.admin === "boolean" &&
    typeof d.can_request_payout === "boolean" &&
    Array.isArray(d.transfers) &&
    d.transfers.every(
      (row) =>
        object(row) &&
        strings(row, ["id", "provider_id", "debit", "credit"]) &&
        minor(row.amount_minor),
    ) &&
    Array.isArray(d.payouts) &&
    d.payouts.every(
      (row) =>
        object(row) &&
        strings(row, ["id", "provider_id", "state"]) &&
        minor(row.amount_minor) &&
        optionalText(row.evidence),
    ) &&
    Array.isArray(d.disputes) &&
    d.disputes.every(
      (row) =>
        object(row) &&
        strings(row, ["booking_id", "provider_id", "reason"]) &&
        optionalText(row.resolution),
    )
  );
}
function bookingUnit(unit: unknown): unit is Schemas["BookingUnit"] {
  return (
    unit === "room" || unit === "vehicle" || unit === "seat" || unit === "group"
  );
}
export function isResources(v: unknown): v is Schemas["OptionsResponse"] {
  return (
    envelope(v) &&
    typeof v.data.timezone === "string" &&
    typeof v.data.version === "number" &&
    ((v.data.min_stay == null && v.data.max_stay == null) ||
      (count(v.data.min_stay) &&
        count(v.data.max_stay) &&
        v.data.min_stay >= 1 &&
        v.data.min_stay <= v.data.max_stay &&
        v.data.max_stay <= 90)) &&
    Array.isArray(v.data.resources) &&
    v.data.resources.every(
      (r) =>
        object(r) &&
        ["id", "kind", "label"].every((k) => typeof r[k] === "string") &&
        bookingUnit(r.unit) &&
        (r.kind === "departure"
          ? (r.unit === "seat" || r.unit === "group") &&
            timestamp(r.start) &&
            timestamp(r.end) &&
            Date.parse(r.end) > Date.parse(r.start)
          : (r.kind === "room" || r.kind === "vehicle") &&
            r.unit === r.kind &&
            r.start == null &&
            r.end == null),
    )
  );
}
export function isAvailableSearch(v: unknown): v is Schemas["SearchResponse"] {
  return (
    list(v) &&
    v.data.every(
      (r) =>
        typeof r.listing_id === "string" &&
        object(r.availability) &&
        r.availability.listing_id === r.listing_id &&
        r.availability.state === "available" &&
        bookingUnit(r.unit) &&
        availabilityData(r.availability),
    )
  );
}

export type FinanceSection = "ledger" | "payouts" | "disputes";
export function isFinancePage(
  v: unknown,
  section: FinanceSection,
  mine: boolean,
): v is Schemas["FinancePageResponse"] {
  if (!envelope(v)) return false;
  const d = v.data;
  const page = { data: d.statement, request_id: v.request_id };
  if (
    !isStatement(page) ||
    !timestamp(d.as_of) ||
    !minor(d.commission_minor) ||
    !counts(d, ["pending_payouts", "open_disputes"])
  )
    return false;
  const { admin, can_request_payout, transfers, payouts, disputes } = page.data;
  if ((mine && admin) || admin === can_request_payout) return false;
  const size = transfers.length + payouts.length + disputes.length;
  return (
    size <= 25 &&
    (section === "ledger"
      ? transfers
      : section === "payouts"
        ? payouts
        : disputes
    ).length === size &&
    transfers.every((row) => timestamp(row.created_at)) &&
    payouts.every((row) => timestamp(row.created_at)) &&
    (d.next_before == null ||
      (size === 25 &&
        typeof d.next_before === "string" &&
        d.next_before.length > 0 &&
        d.next_before.length <= 256))
  );
}
