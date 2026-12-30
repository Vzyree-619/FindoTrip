import type { components } from "../api/schema";
import { cents } from "./listing.ts";

type S = components["schemas"];
export type ListingKind = "property" | "vehicle" | "tour";
export function isListingKind(kind: unknown): kind is ListingKind {
  return kind === "property" || kind === "vehicle" || kind === "tour";
}

export class ListingFieldError extends Error {
  field: string;
  constructor(field: string, message: string) {
    super(message);
    this.field = field;
  }
}

export const maxListingPhotos = 12;

export function withCover(ids: readonly string[], cover: string) {
  // A removed photo cannot reappear through a stale cover control.
  if (!ids.includes(cover)) return [...ids];
  return [cover, ...ids.filter((id) => id !== cover)];
}

export function mediaChoices(
  media: S["MediaDto"][],
  purpose: "listing_image" | "provider_document",
  attached: readonly string[],
) {
  // The uploads endpoint returns only the 200 most recent objects. Attachments
  // on the owned listing continue to exist outside that window. Preserve their
  // saved order. The API rechecks every proposed ID, purpose and owner on save.
  return Array.from(
    new Set([
      ...attached,
      ...media
        .filter((m) => m.purpose === purpose && m.status === "complete")
        .map((m) => m.id),
    ]),
  );
}

// The backend accepts up to 10^12 minor units, inclusive.
export function listingAmount(value: string) {
  return /^10000000000(?:\.00?)?$/.test(value) ? "1000000000000" : cents(value);
}

const bytes = new TextEncoder();
function validText(value: string, multiline = false) {
  return !/\p{Cc}/u.test(multiline ? value.replace(/[\t\r\n]/g, "") : value);
}

function stringField(form: URLSearchParams, name: string) {
  const values = form.getAll(name);
  if (values.length > 1)
    throw new ListingFieldError(
      name,
      "A field was sent twice. Reload the editor before saving.",
    );
  return values[0]?.trim() ?? "";
}

function whole(
  form: URLSearchParams,
  name: string,
  label: string,
  min: number,
  max: number,
) {
  const value = stringField(form, name);
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) {
    throw new ListingFieldError(
      name,
      `${label} must be a whole number between ${min} and ${max}.`,
    );
  }
  return Number(value);
}

function revision(form: URLSearchParams) {
  return whole(form, "revision", "The listing revision", 1, 2147483647);
}

export function listingInput(
  form: URLSearchParams,
  params: { kind?: string; id?: string },
): S["ListingInput"] {
  const value = (name: string) => stringField(form, name);
  const kind = params.kind ?? value("kind");
  if (
    !isListingKind(kind) ||
    (params.kind && form.has("kind") && value("kind") !== kind)
  )
    throw new ListingFieldError("kind", "Choose a valid listing category.");
  const text = (
    name: string,
    label: string,
    min: number,
    max: number,
    multiline = false,
  ) => {
    const v = value(name);
    // Rust bounds trimmed UTF-8 bytes. A translated title can be below the
    // browser character limit and still be too long for the API.
    if (!validText(v, multiline))
      throw new ListingFieldError(
        name,
        `Remove special control characters from ${label}.`,
      );
    const length = bytes.encode(v).length;
    if (length < min)
      throw new ListingFieldError(name, `Add more detail to ${label}.`);
    if (length > max)
      throw new ListingFieldError(
        name,
        `Shorten ${label}. The limit is ${max} bytes, and some characters use more than one byte.`,
      );
    return v;
  };
  const lines = (
    name: string,
    label: string,
    max: number,
    required = false,
  ) => {
    const items = value(name)
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (required && !items.length)
      throw new ListingFieldError(name, `Add at least one entry for ${label}.`);
    if (
      items.length > max ||
      items.some((item) => bytes.encode(item).length > 200 || !validText(item))
    )
      throw new ListingFieldError(
        name,
        `Use up to ${max} lines for ${label}, with no more than 200 bytes per line.`,
      );
    return items;
  };
  const amount = (name: string, label: string) => {
    const input = value(name);
    try {
      return listingAmount(input);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
    throw new ListingFieldError(
      name,
      `Enter ${label} in PKR up to 10,000,000,000, with at most two decimal places. Leave out commas.`,
    );
  };
  const range = (name: string, label: string, max: number, min = 1) =>
    whole(form, name, label, min, max);
  const choice = (name: string, label: string, options: string[]) => {
    const v = value(name);
    if (!options.includes(v))
      throw new ListingFieldError(name, `Choose ${label}.`);
    return v;
  };
  const time = (name: string, label: string) => {
    const v = value(name);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))
      throw new ListingFieldError(name, `Enter a valid ${label} time.`);
    return v;
  };
  const photos = form.getAll("media_ids");
  if (
    photos.length > maxListingPhotos ||
    photos.some((id) => !id.trim()) ||
    new Set(photos).size !== photos.length
  )
    throw new ListingFieldError(
      "photos",
      "Choose up to 12 different listing photos.",
    );
  const common: S["ListingInput"] = {
    expected_revision: params.id ? revision(form) : null,
    kind,
    title: text("title", "the title", 3, 160),
    description: text("description", "the description", 10, 8000, true),
    city: text("city", "the city", 2, 100),
    country: text("country", "the country", 2, 80),
    amenities: lines("amenities", "amenities", 30),
    currency: "PKR",
    rate_minor: amount("rate", "the base rate"),
    media_ids: withCover(photos, value("cover_id")),
    property: null,
    tour: null,
    vehicle: null,
  };
  if (kind === "property") {
    const count = range("room_count", "Number of room types", 30);
    const roomIds = new Set<string>();
    function roomId(index: number) {
      const id = value(`room_${index}_id`);
      if (!id) return null;
      if (!params.id || roomIds.has(id))
        throw new ListingFieldError(
          "room_count",
          "The saved rooms have changed. Check the saved version and try again.",
        );
      roomIds.add(id);
      return id;
    }
    common.property = {
      property_type: text("property_type", "the property type", 2, 60),
      address: text("address", "the property address", 5, 500),
      check_in: time("check_in", "check-in"),
      check_out: time("check_out", "check-out"),
      cancellation_policy: text(
        "cancellation_policy",
        "the cancellation policy",
        5,
        1000,
        true,
      ),
      house_rules: text("house_rules", "the house rules", 2, 1000, true),
      rooms: Array.from({ length: count }, (_, i) => ({
        id: roomId(i),
        name: text(`room_${i}_name`, `room type ${i + 1}’s name`, 2, 100),
        beds: text(
          `room_${i}_beds`,
          `room type ${i + 1}’s bed configuration`,
          2,
          200,
        ),
        capacity: range(`room_${i}_capacity`, "Guests per room", 100),
        units: range(`room_${i}_units`, "Number of rooms", 1000),
        rate_minor: amount(`room_${i}_rate`, `the rate for room type ${i + 1}`),
      })),
    };
  } else if (kind === "vehicle") {
    common.vehicle = {
      make: text("make", "the make", 2, 500),
      model: text("model", "the model", 2, 500),
      year: range("year", "Year", 2100, 1950),
      seats: range("seats", "Seats", 100),
      transmission: choice("transmission", "a transmission", [
        "automatic",
        "manual",
      ]),
      fuel: choice("fuel", "a fuel type", [
        "petrol",
        "diesel",
        "electric",
        "hybrid",
      ]),
      pricing_unit: choice("pricing_unit", "a pricing unit", ["day", "hour"]),
      driver_policy: text("driver_policy", "the driver policy", 2, 500, true),
      insurance_policy: text(
        "insurance_policy",
        "the insurance policy",
        2,
        500,
        true,
      ),
      deposit_minor: amount("deposit", "the deposit"),
      license_requirement: text(
        "license_requirement",
        "licence requirements",
        2,
        500,
        true,
      ),
      credential_media_id: value("credential_media_id"),
    };
    if (!common.vehicle.credential_media_id)
      throw new ListingFieldError(
        "credential_media_id",
        "Choose the private PDF for this vehicle.",
      );
  } else {
    common.tour = {
      duration_minutes: range("duration_minutes", "Duration", 43200),
      capacity: range("capacity", "Group size", 500),
      departure_policy: choice("departure_policy", "a departure type", [
        "private",
        "shared",
      ]),
      languages: lines("languages", "languages", 10, true),
      itinerary: lines("itinerary", "the itinerary", 50, true),
      inclusions: lines("inclusions", "inclusions", 30),
      exclusions: lines("exclusions", "exclusions", 30),
      requirements: text("requirements", "guest requirements", 2, 1000, true),
      meeting_point: text("meeting_point", "the meeting point", 3, 500),
    };
  }
  return common;
}

const staffActions = [
  "approved",
  "changes_requested",
  "rejected",
  "publish",
  "unpublish",
  "feature",
  "unfeature",
  "archive",
  "archive_room",
];
const ownerActions = ["submit", "publish", "unpublish", "archive"];

export function listingDecision(
  form: URLSearchParams,
  staff: boolean,
): S["ListingAction"] {
  const action = stringField(form, "action");
  if (!(staff ? staffActions : ownerActions).includes(action))
    throw new ListingFieldError(
      "action",
      "Choose an available listing action.",
    );
  const reason = staff ? stringField(form, "reason") : "";
  if (
    staff &&
    (bytes.encode(reason).length < 3 ||
      bytes.encode(reason).length > 1000 ||
      !validText(reason))
  )
    throw new ListingFieldError(
      "reason",
      "Enter a reason between 3 and 1,000 bytes on a single line.",
    );
  const room = action === "archive_room" ? stringField(form, "room_id") : null;
  if (room === "")
    throw new ListingFieldError("room_id", "Choose an active room.");

  return {
    action,
    expected_revision: revision(form),
    reason: reason || null,
    ...(room ? { room_id: room } : {}),
  };
}
