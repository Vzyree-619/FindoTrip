import type { components } from "../schema.d.ts";
import {
  count,
  envelope,
  list,
  object,
  resourceId,
  strings,
  timestamp,
} from "./common.ts";
type Schemas = components["schemas"];
type Row = Record<string, unknown>;
function positive(value: unknown, max: number) {
  return count(value) && value > 0 && value <= max;
}
function price(value: unknown) {
  return (
    typeof value === "string" &&
    /^(?:0|[1-9]\d{0,11}|1000000000000)$/.test(value)
  );
}
function lines(value: unknown, max: number, min = 0) {
  return (
    Array.isArray(value) &&
    value.length >= min &&
    value.length <= max &&
    value.every((v) => typeof v === "string")
  );
}
function distinctIds(value: unknown, max: number) {
  return (
    Array.isArray(value) &&
    value.length <= max &&
    value.every(resourceId) &&
    new Set(value).size === value.length
  );
}
function property(value: unknown) {
  if (
    !object(value) ||
    !strings(value, [
      "property_type",
      "address",
      "check_in",
      "check_out",
      "house_rules",
      "cancellation_policy",
    ]) ||
    !Array.isArray(value.rooms) ||
    !value.rooms.length ||
    value.rooms.length > 30
  )
    return false;
  const seen = new Set<string>();
  for (const room of value.rooms) {
    if (
      !object(room) ||
      !resourceId(room.id) ||
      seen.has(room.id) ||
      !strings(room, ["name", "beds"]) ||
      !positive(room.capacity, 100) ||
      !positive(room.units, 1000) ||
      !price(room.rate_minor)
    )
      return false;
    seen.add(room.id);
  }
  return true;
}
function vehicle(value: unknown, publicPage: boolean) {
  return (
    object(value) &&
    strings(value, [
      "make",
      "model",
      "driver_policy",
      "insurance_policy",
      "license_requirement",
    ]) &&
    count(value.year) &&
    value.year >= 1950 &&
    value.year <= 2100 &&
    positive(value.seats, 100) &&
    (value.pricing_unit === "day" || value.pricing_unit === "hour") &&
    (value.transmission === "automatic" || value.transmission === "manual") &&
    ["petrol", "diesel", "electric", "hybrid"].some((f) => f === value.fuel) &&
    price(value.deposit_minor) &&
    (publicPage
      ? value.credential_media_id === ""
      : resourceId(value.credential_media_id))
  );
}
function tour(value: unknown) {
  return (
    object(value) &&
    strings(value, ["meeting_point", "requirements"]) &&
    positive(value.duration_minutes, 43200) &&
    positive(value.capacity, 500) &&
    (value.departure_policy === "shared" ||
      value.departure_policy === "private") &&
    lines(value.languages, 10, 1) &&
    lines(value.itinerary, 50, 1) &&
    lines(value.inclusions, 30) &&
    lines(value.exclusions, 30)
  );
}

// Anything returned by a public loader can end up in the SSR document. A
// credential or staff action in that projection must fail before rendering.
export function listingData(v: Row, publicPage = false) {
  if (
    !resourceId(v.id) ||
    !resourceId(v.owner_id) ||
    !positive(v.revision, 2147483647) ||
    !strings(v, ["title", "description", "city", "country"]) ||
    v.currency !== "PKR" ||
    !price(v.rate_minor) ||
    !lines(v.amenities, 30) ||
    !distinctIds(v.media_ids, 12) ||
    ![
      "approved",
      "draft",
      "submitted",
      "changes_requested",
      "rejected",
      "archived",
    ].some((s) => s === v.status) ||
    typeof v.published !== "boolean" ||
    typeof v.featured !== "boolean" ||
    (v.published && v.status !== "approved") ||
    (v.featured && !v.published) ||
    !count(v.rating_count) ||
    (v.rating_count === 0
      ? v.rating != null
      : typeof v.rating !== "string" ||
        !/^([1-4](\.\d+)?|5(\.0+)?)$/.test(v.rating)) ||
    !Array.isArray(v.history) ||
    v.history.length > 100 ||
    (publicPage && (!v.published || v.history.length > 0)) ||
    !v.history.every(
      (event) =>
        object(event) &&
        strings(event, ["action", "reason"]) &&
        timestamp(event.at),
    )
  )
    return false;
  switch (v.kind) {
    case "property":
      return v.vehicle == null && v.tour == null && property(v.property);
    case "tour":
      return v.vehicle == null && v.property == null && tour(v.tour);
    case "vehicle":
      return (
        v.tour == null && v.property == null && vehicle(v.vehicle, publicPage)
      );
    default:
      return false;
  }
}
export function isListing(value: unknown): value is Schemas["ListingResponse"] {
  return envelope(value) && listingData(value.data);
}
export function isPublicListing(
  value: unknown,
): value is Schemas["ListingResponse"] {
  return envelope(value) && listingData(value.data, true);
}
function validPage(v: Row, publicPage: boolean) {
  if (
    !Array.isArray(v.items) ||
    !count(v.total) ||
    !count(v.page) ||
    !positive(v.page, 10000) ||
    !count(v.per_page) ||
    !positive(v.per_page, 50)
  )
    return false;
  const offset = (v.page - 1) * v.per_page;
  return (
    v.items.length === Math.max(0, Math.min(v.per_page, v.total - offset)) &&
    v.has_more === offset + v.per_page < v.total &&
    v.items.every((item) => object(item) && listingData(item, publicPage)) &&
    new Set(v.items.map((item) => item.id)).size === v.items.length
  );
}
export function isListings(
  value: unknown,
): value is Schemas["ListingsResponse"] {
  return envelope(value) && validPage(value.data, false);
}
export function isPublicListings(
  value: unknown,
): value is Schemas["ListingsResponse"] {
  return envelope(value) && validPage(value.data, true);
}
function mediaData(v: Row) {
  const valid =
    v.purpose === "provider_document" || v.purpose === "ticket_document"
      ? v.content_type === "application/pdf"
      : ["listing_image", "review_photo", "ticket_photo", "chat_photo"].some(
          (p) => p === v.purpose,
        ) &&
        (v.content_type === "image/jpeg" || v.content_type === "image/png");
  return (
    valid &&
    resourceId(v.id) &&
    positive(v.size, 5 * 1024 * 1024) &&
    (v.status === "pending" ||
      v.status === "uploaded" ||
      v.status === "complete")
  );
}
export function isMedia(value: unknown): value is Schemas["MediaResponse"] {
  return envelope(value) && mediaData(value.data);
}
export function isMediaList(
  value: unknown,
): value is Schemas["MediaListResponse"] {
  return list(value) && value.data.length <= 200 && value.data.every(mediaData);
}
