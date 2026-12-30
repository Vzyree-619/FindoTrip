import assert from "node:assert/strict";
import { test } from "node:test";
import { createApiClient } from "../../packages/api-client/src/index.ts";
import {
  isListing,
  isListings,
  isPublicListing,
  isPublicListings,
  isMedia,
  isMediaList,
} from "../../packages/api-client/src/validation/listings.ts";

const envelope = (data: unknown) => ({ data, request_id: "test" });
const vehicle = {
  make: "Example",
  model: "Example",
  year: 2026,
  seats: 4,
  transmission: "automatic",
  fuel: "electric",
  pricing_unit: "day",
  driver_policy: "Driver included",
  insurance_policy: "Covered",
  license_requirement: "Valid licence",
  deposit_minor: "0",
  credential_media_id: "doc-1",
};
const event = {
  action: "approved",
  reason: "Approved for publication",
  at: "2026-12-30T10:00:00+05:00",
};
const listing = {
  id: "listing-1",
  owner_id: "provider-1",
  kind: "vehicle",
  title: "City rental",
  description: "A small car.",
  city: "Islamabad",
  country: "Pakistan",
  status: "approved",
  published: true,
  featured: false,
  revision: 2,
  amenities: ["Charging"],
  rate_minor: "150000",
  currency: "PKR",
  rating: null,
  rating_count: 0,
  media_ids: ["photo-1"],
  history: [event],
  property: null,
  tour: null,
  vehicle,
};
const redacted = {
  ...listing,
  history: [],
  vehicle: { ...vehicle, credential_media_id: "" },
};
const results = (item: unknown) => ({
  items: [item],
  page: 1,
  per_page: 12,
  has_more: false,
  total: 1,
});
test("public detail and discovery refuse private documents, review history and unpublished listings", async () => {
  assert.ok(isListing(envelope(listing)));
  assert.ok(isListings(envelope(results(listing))));
  assert.ok(isPublicListing(envelope(redacted)));
  assert.ok(isPublicListings(envelope(results(redacted))));
  assert.ok(!isListing(envelope(redacted)));
  for (const row of [
    listing,
    { ...redacted, vehicle },
    { ...redacted, history: [event] },
    { ...redacted, published: false },
    { ...redacted, status: "submitted" },
  ]) {
    assert.ok(!isPublicListing(envelope(row)));
    assert.ok(!isPublicListings(envelope(results(row))));
  }
  const client = createApiClient({
    origin: "https://api.example.test",
    async fetch(request) {
      return Response.json(
        envelope(
          String(request).endsWith("catalog") ? results(listing) : listing,
        ),
      );
    },
  });
  await assert.rejects(client.catalog());
  await assert.rejects(client.listing(listing.id));
  assert.equal(
    (await client.ownedListing(listing.id)).data.vehicle?.credential_media_id,
    "doc-1",
  );
});

test("listing projections reject unsafe references and invalid price, rating and category data", () => {
  for (const update of [
    { id: "../other" },
    { owner_id: "bad?scope=all" },
    { media_ids: ["bad/path"] },
    { media_ids: ["a", "a"] },
    { rate_minor: "-1" },
    { rate_minor: "1000000000001" },
    { rating_count: 1, rating: "5.01" },
    { rating_count: 1, rating: null },
    { revision: 0 },
    { amenities: [1] },
    { history: [{ ...event, at: "tomorrow" }] },
    { vehicle: { ...vehicle, credential_media_id: "../document" } },
    { vehicle: { ...vehicle, deposit_minor: "1.5" } },
    { vehicle: { ...vehicle, pricing_unit: "random" } },
    { kind: "unknown" },
    { kind: "tour" },
    { tour: {} },
  ])
    assert.ok(!isListing(envelope({ ...listing, ...update })));
  assert.ok(
    isListing(envelope({ ...listing, rating_count: 1, rating: "4.50" })),
  );
  for (const update of [
    { page: 0 },
    { per_page: 51 },
    { total: 0 },
    { has_more: true },
    { total: 2, items: [listing, listing] },
  ])
    assert.ok(!isListings(envelope({ ...results(listing), ...update })));
});
test("property rooms and tour arrays are checked before editor rendering", () => {
  const room = {
    id: "room-1",
    name: "Double",
    capacity: 2,
    units: 1,
    beds: "Double",
    rate_minor: "10000",
  };
  const property = {
    property_type: "Hotel",
    address: "Street",
    check_in: "14:00",
    check_out: "11:00",
    house_rules: "Quiet hours",
    cancellation_policy: "Before check-in",
    rooms: [room],
  };
  const stay = { ...listing, kind: "property", vehicle: null, property };
  assert.ok(isListing(envelope(stay)));
  for (const rooms of [
    [],
    [room, room],
    [{ ...room, id: null }],
    [{ ...room, units: 0 }],
    [{ ...room, rate_minor: "none" }],
  ])
    assert.ok(
      !isListing(envelope({ ...stay, property: { ...property, rooms } })),
    );
  const tour = {
    duration_minutes: 90,
    languages: ["Urdu"],
    itinerary: ["Visit the fort"],
    inclusions: [],
    exclusions: [],
    requirements: "Sun hat",
    departure_policy: "private",
    capacity: 8,
    meeting_point: "Main gate",
  };
  const walk = { ...listing, kind: "tour", tour, vehicle: null };
  assert.ok(isListing(envelope(walk)));
  for (const change of [
    { languages: [] },
    { itinerary: [null] },
    { inclusions: "Water" },
    { capacity: -1 },
    { departure_policy: "invalid" },
  ])
    assert.ok(!isListing(envelope({ ...walk, tour: { ...tour, ...change } })));
});
test("media validation binds content types to their purpose, size, status and ID", () => {
  const photo = {
    id: "photo-1",
    purpose: "listing_image",
    content_type: "image/png",
    size: 512,
    status: "complete",
  };
  const pdf = {
    ...photo,
    id: "doc-1",
    purpose: "provider_document",
    content_type: "application/pdf",
  };
  assert.ok(isMediaList(envelope([photo, pdf])));
  for (const invalid of [
    { ...photo, id: "../user" },
    { ...photo, status: "invalid" },
    { ...photo, size: 0 },
    { ...photo, size: 5242881 },
    { ...photo, content_type: "application/pdf" },
    { ...pdf, content_type: "image/png" },
  ]) {
    assert.ok(!isMedia(envelope(invalid)));
    assert.ok(!isMediaList(envelope([photo, invalid])));
  }
});
