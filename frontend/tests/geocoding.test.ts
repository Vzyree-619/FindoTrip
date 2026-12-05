import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createPlaceSearch,
  pakistanPoint,
} from "../app/lib/geocoding.server.ts";

test("location search validates coordinates and caches Pakistan-only results", async () => {
  let calls = 0;
  const search = createPlaceSearch(async (input) => {
    calls++;
    const url = new URL(String(input));
    assert.equal(url.hostname, "geo.example.test");
    assert.equal(url.searchParams.get("countrycodes"), "pk");
    assert.equal(url.searchParams.get("q"), "Islamabad");
    return Response.json([
      {
        display_name: "Islamabad, Pakistan",
        lat: "33.6905",
        lon: "73.0505",
        address: { country_code: "pk" },
      },
      {
        display_name: "Outside Pakistan",
        lat: "28",
        lon: "77",
        address: { country_code: "in" },
      },
    ]);
  });
  const origin = "https://geo.example.test";
  const results = await search(origin, "Islamabad");
  assert.equal(results.length, 1);
  assert.equal(results[0]?.label, "Islamabad, Pakistan");
  assert.equal(results[0]?.point, pakistanPoint("33.6905,73.0505"));
  assert.deepEqual(await search(origin, "islamabad"), results);
  await assert.rejects(search(origin, "Lahore"), /busy/);
  assert.equal(calls, 1);
  assert.equal(pakistanPoint("0,0"), null);
  assert.equal(pakistanPoint("33,73/extra"), null);
});

test("refreshing an expired location preserves the cache limit", async () => {
  let time = 0;
  let calls = 0;
  const search = createPlaceSearch(
    async () => {
      calls++;
      return Response.json([]);
    },
    () => time,
  );
  const origin = "https://geo.example.test";
  for (let index = 0; index < 128; index++) {
    await search(origin, `Place ${index}`);
    time += 1101;
  }
  time += 24 * 60 * 60_000;
  await search(origin, "Place 127");
  time += 1101;
  await search(origin, "Place 0");
  assert.equal(calls, 130);
  await search(origin, "Place 127");
  assert.equal(calls, 130);
});
