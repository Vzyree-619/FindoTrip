import assert from "node:assert/strict";
import { test } from "node:test";
import {
  listingAmount,
  listingDecision,
  listingInput,
  ListingFieldError,
  mediaChoices,
  withCover,
} from "../app/lib/listing-form.ts";

const base = {
  title: "  A walk through Karimabad  ",
  description: "Meet at the orchard.\nReturn by sunset.",
  city: "Hunza",
  country: "Pakistan",
  rate: "3250.50",
  amenities: "  Tea \r\n\r\n Walking sticks  ",
  revision: "2",
};
const tour = {
  ...base,
  kind: "tour",
  duration_minutes: "180",
  capacity: "12",
  languages: "اردو\r\nEnglish",
  itinerary: " Old market \r\n Fort \n\n",
  requirements: "Walking shoes",
  meeting_point: "North gate",
  departure_policy: "shared",
};
const vehicle = {
  ...base,
  kind: "vehicle",
  make: "Sample",
  model: "EV",
  seats: "4",
  year: "2026",
  transmission: "automatic",
  fuel: "electric",
  pricing_unit: "hour",
  deposit: "1500",
  driver_policy: "Driver included",
  insurance_policy: "Insurance included",
  license_requirement: "Valid licence required",
  credential_media_id: "saved-pdf",
};
const property = {
  ...base,
  kind: "property",
  address: "Orchard Road",
  property_type: "Guest house",
  check_in: "14:00",
  check_out: "11:00",
  house_rules: "Quiet hours\nNo smoking",
  cancellation_policy: "Cancel before arrival",
  room_count: "2",
  room_0_id: "existing-room",
  room_0_name: "Double",
  room_0_capacity: "2",
  room_0_units: "1",
  room_0_rate: "2500",
  room_0_beds: "One king",
  room_1_name: "Family room",
  room_1_capacity: "4",
  room_1_units: "3",
  room_1_rate: "5000.5",
  room_1_beds: "Two doubles",
};
const issue = (field: string) => (error: unknown) =>
  error instanceof ListingFieldError && error.field === field;

test("tour drafts preserve multilingual text and normalize line lists and PKR", () => {
  const form = new URLSearchParams(tour);
  form.delete("kind");
  form.set("currency", "USD");
  form.set("owner_id", "wrong-user");
  form.set("published", "true");
  const result = listingInput(form, { kind: "tour" });
  assert.equal(result.title, "A walk through Karimabad");
  assert.equal(result.currency, "PKR");
  assert.equal(result.rate_minor, "325050");
  assert.deepEqual(result.tour?.languages, ["اردو", "English"]);
  assert.deepEqual(result.amenities, ["Tea", "Walking sticks"]);
  assert.deepEqual(result.tour?.itinerary, ["Old market", "Fort"]);
  assert.deepEqual(result.tour?.inclusions, []);
  assert.equal(result.property, null);
  assert.equal(result.vehicle, null);
  assert.equal(result.expected_revision, null);
  assert.equal("owner_id" in result || "published" in result, false);
});

test("price conversion is exact through the largest permitted PKR amount", () => {
  for (const [input, expected] of [
    ["0", "0"],
    ["0.01", "1"],
    ["9999999999.99", "999999999999"],
    ["10000000000.0", "1000000000000"],
    ["10000000000", "1000000000000"],
    ["10000000000.00", "1000000000000"],
  ])
    assert.equal(listingAmount(input), expected);
  for (const invalid of [
    "10000000000.01",
    "10000000001",
    "1e5",
    "1,000",
    "0.001",
    "",
    "-1",
    "NaN",
  ])
    assert.throws(() => listingAmount(invalid), RangeError);
});

test("invalid tour fields point to the control including byte limits and repeated fields", () => {
  for (const [field, value] of [
    ["rate", "1,200"],
    ["title", "ژ".repeat(81)],
    ["title", "Hi\nthere"],
    ["city", "Gilgit\u0000"],
    ["capacity", "0"],
    ["capacity", "2.1"],
    ["duration_minutes", "43201"],
    ["languages", "\r\n"],
    ["itinerary", "\t"],
    ["inclusions", "ژ".repeat(101)],
    ["departure_policy", "any"],
    ["amenities", "item\n".repeat(31)],
    ["revision", "2147483648"],
  ])
    assert.throws(
      () =>
        listingInput(new URLSearchParams({ ...tour, [field]: value }), {
          id: "listing",
        }),
      issue(field),
    );
  const form = new URLSearchParams(tour);
  assert.throws(() => listingInput(form, { kind: "property" }), issue("kind"));
  form.append("kind", "tour");
  assert.throws(() => listingInput(form, { kind: "tour" }), issue("kind"));
});

test("rooms retain saved IDs and new rows, with independent rates and capacities", () => {
  const saved = listingInput(new URLSearchParams(property), { id: "listing" });
  assert.equal(saved.expected_revision, 2);
  assert.deepEqual(
    saved.property?.rooms.map(({ id, rate_minor, capacity, units }) => ({
      id,
      rate_minor,
      capacity,
      units,
    })),
    [
      { id: "existing-room", rate_minor: "250000", capacity: 2, units: 1 },
      { id: null, rate_minor: "500050", capacity: 4, units: 3 },
    ],
  );
  for (const [field, value] of [
    ["check_in", "24:00"],
    ["check_out", "11:60"],
    ["room_count", "31"],
    ["room_0_beds", " "],
    ["room_1_units", "1001"],
    ["room_0_rate", "-50"],
  ])
    assert.throws(
      () =>
        listingInput(new URLSearchParams({ ...property, [field]: value }), {
          id: "listing",
        }),
      issue(field),
    );
  assert.throws(
    () =>
      listingInput(
        new URLSearchParams({ ...property, room_1_id: "existing-room" }),
        { id: "listing" },
      ),
    issue("room_count"),
  );
  assert.throws(
    () => listingInput(new URLSearchParams(property), { kind: "property" }),
    issue("room_count"),
  );
});

test("vehicle drafts have a separate document, unit and deposit with bounded fields", () => {
  const saved = listingInput(new URLSearchParams(vehicle), { id: "listing" });
  assert.equal(saved.vehicle?.credential_media_id, "saved-pdf");
  assert.deepEqual(saved.media_ids, []);
  assert.equal(saved.vehicle?.deposit_minor, "150000");
  assert.equal(saved.vehicle?.pricing_unit, "hour");
  for (const [field, value] of [
    ["year", "1949"],
    ["seats", "101"],
    ["transmission", "none"],
    ["pricing_unit", "week"],
    ["fuel", "other"],
    ["deposit", "-1"],
    ["credential_media_id", ""],
  ])
    assert.throws(
      () =>
        listingInput(new URLSearchParams({ ...vehicle, [field]: value }), {
          id: "listing",
        }),
      issue(field),
    );
});

test("attachments outside recent uploads survive, with completed photos and PDFs kept separate", () => {
  const media = Array.from({ length: 200 }, (_, i) => ({
    id: "photo-" + i,
    purpose: "listing_image",
    status: "complete",
    content_type: "image/jpeg",
    size: 100,
  }));
  media[0].status = "uploaded";
  media[1].purpose = "provider_document";
  media[1].content_type = "application/pdf";
  const photos = mediaChoices(media, "listing_image", ["older", "photo-8"]);
  assert.equal(photos.length, 199);
  assert.deepEqual(photos.slice(0, 3), ["older", "photo-8", "photo-2"]);
  assert.deepEqual(
    mediaChoices(media, "provider_document", ["older-private"]),
    ["older-private", "photo-1"],
  );
  assert.deepEqual(withCover(photos, "removed"), photos);
  assert.deepEqual(withCover(photos, "photo-4").slice(0, 3), [
    "photo-4",
    "older",
    "photo-8",
  ]);
  const form = new URLSearchParams(tour);
  for (const id of photos.slice(0, 12)) form.append("media_ids", id);
  form.set("cover_id", "photo-4");
  assert.deepEqual(
    listingInput(form, { kind: "tour" }).media_ids,
    withCover(photos.slice(0, 12), "photo-4"),
  );
  form.append("media_ids", "extra");
  assert.throws(() => listingInput(form, { kind: "tour" }), issue("photos"));
  form.set("media_ids", "again");
  form.append("media_ids", "again");
  assert.throws(() => listingInput(form, { kind: "tour" }), issue("photos"));
});

test("listing actions validate staff decisions, revision and scope before API calls", () => {
  const form = new URLSearchParams({
    action: "archive_room",
    reason: "  Safety inspection  ",
    revision: "12",
    room_id: "room",
  });
  assert.deepEqual(listingDecision(form, true), {
    action: "archive_room",
    expected_revision: 12,
    reason: "Safety inspection",
    room_id: "room",
  });
  assert.throws(() => listingDecision(form, false), issue("action"));
  form.set("action", "submit");
  assert.throws(() => listingDecision(form, true), issue("action"));
  assert.deepEqual(listingDecision(form, false), {
    action: "submit",
    expected_revision: 12,
    reason: null,
  });
  form.set("action", "approved");
  form.set("reason", " ");
  assert.throws(() => listingDecision(form, true), issue("reason"));
  form.set("action", "publish");
  form.set("revision", "0");
  assert.throws(() => listingDecision(form, false), issue("revision"));
  form.append("action", "archive");
  assert.throws(() => listingDecision(form, false), issue("action"));
});
