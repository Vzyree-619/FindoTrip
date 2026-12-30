import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validDay,
  travelRange,
  validQuantity,
  availabilityAfterLogin,
} from "../app/lib/travel-search.ts";

test("search rejects impossible days, swapped ranges, malformed dates and long stays", () => {
  assert.ok(validDay("2028-02-29"));
  assert.ok(!validDay("0000-01-01"));
  assert.equal(
    travelRange("unknown", "2028-01-02T01:00", "2028-01-03T01:00"),
    null,
  );
  assert.ok(!validDay("2027-02-29"));
  assert.ok(!validDay("2028-13-01"));
  for (const [kind, start, end] of [
    ["property", "2027-02-29", "2027-03-10"],
    ["property", "2027-01-10", "2027-01-10"],
    ["property", "2027-01-01", "2027-04-02"],
    ["property", "2027-01-01T01:00Z", "2027-01-02"],
    ["vehicle", "2027-04-31T08:00", "2027-05-05T08:00"],
    ["vehicle", "2027-01-01T09:00", "2027-01-01T03:00:00Z"],
    ["tour", "2027-01-01", "2027-01-10"],
    ["tour", "01/02/27", "01/26/27"],
  ])
    assert.equal(travelRange(kind, start, end), null);
  assert.ok(travelRange("property", "2027-01-01", "2027-04-01"));
  assert.deepEqual(
    travelRange("tour", "2027-01-01T09:00", "2027-01-01T05:00:00Z"),
    { from: "2027-01-01T09:00:00+05:00", to: "2027-01-01T05:00:00Z" },
  );
  for (const q of ["0", "-1", "+2", "1.0", "1e3", " 1", "1001"])
    assert.ok(!validQuantity(q));
  assert.ok(validQuantity("1000"));
});

test("a password sign-in can only resume a locally constructed public availability URL", () => {
  const params = new URLSearchParams({
    listing: "abc-123",
    resource_id: "room_2",
    from: "2027-02-28",
    to: "2027-03-03",
    quantity: "2",
    promotion_code: "SENSITIVE",
    returnTo: "//example.test",
  });
  const repeated = new URLSearchParams(params);
  repeated.append("listing", "other");
  assert.equal(availabilityAfterLogin(repeated), null);
  assert.equal(
    availabilityAfterLogin(params),
    "/availability/abc-123?resource_id=room_2&from=2027-02-28&to=2027-03-03&quantity=2",
  );
  for (const [name, value] of [
    ["listing", "//example.test"],
    ["listing", ".."],
    ["resource_id", "x?admin=true"],
    ["from", "invalid"],
    ["quantity", "-1"],
  ]) {
    const invalid = new URLSearchParams(params);
    invalid.set(name, value);
    assert.equal(availabilityAfterLogin(invalid), null);
  }
});
