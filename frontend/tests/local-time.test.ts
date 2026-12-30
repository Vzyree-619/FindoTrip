import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pakistanInput,
  pakistanInstant,
  tomorrowInPakistan,
  dayBoundary,
  dateValue,
  localDay,
  localTime,
} from "../app/lib/local-time.ts";

test("service filters accept calendar days and preserve precise existing links", () => {
  assert.equal(dayBoundary("2027-01-01"), "2027-01-01T00:00:00+05:00");
  const boundary = "2026-12-31T19:00:00Z";
  assert.equal(dayBoundary(boundary), boundary);
  assert.equal(dateValue(boundary), "2027-01-01");
  assert.equal(localDay(boundary), "1 Jan 2027");
  assert.equal(localTime(boundary), "1 Jan 2027, 00:00 PKT");
  assert.equal(dayBoundary(""), "");
  assert.equal(dateValue("unparseable"), "");
});

test("Pakistan time controls preserve instants, including midnight and explicit offsets", () => {
  assert.equal(
    pakistanInstant("2027-01-01T09:05"),
    "2027-01-01T09:05:00+05:00",
  );
  assert.equal(pakistanInput("2027-01-01T01:23:00+04:00"), "2027-01-01T02:23");
  const midnight = "2026-12-31T19:00:03Z";
  assert.equal(pakistanInput(midnight), "2027-01-01T00:00:03");
  assert.equal(
    Date.parse(pakistanInstant(pakistanInput(midnight))),
    Date.parse(midnight),
  );
  assert.equal(pakistanInstant(midnight), midnight);
  assert.equal(pakistanInstant("2027-01-01"), "2027-01-01");
  assert.equal(tomorrowInPakistan(Date.parse(midnight)), "2027-01-02");
});
