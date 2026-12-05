import assert from "node:assert/strict";
import { test } from "node:test";
import { createWeatherLookup } from "../app/lib/weather.server.ts";

test("weather coalesces lookups and labels a bounded fallback during an outage", async () => {
  let now = Date.parse("2026-11-17T08:00:00Z");
  let calls = 0;
  const lookup = createWeatherLookup(
    async (url) => {
      calls += 1;
      assert.equal(new URL(String(url)).hostname, "wttr.in");
      if (calls > 1) return new Response(null, { status: 503 });
      return Response.json({
        nearest_area: [
          {
            country: [{ value: "Pakistan" }],
            areaName: [{ value: "Islamabad" }],
          },
        ],
        current_condition: [{ temp_C: "0", weatherDesc: [{ value: "Clear" }] }],
        weather: [{ date: "2026-11-17", mintempC: "-2", maxtempC: "11" }],
      });
    },
    () => now,
  );

  const [first, second] = await Promise.all([
    lookup("Islamabad"),
    lookup("Islamabad"),
  ]);
  assert.deepEqual(first, second);
  assert.equal(first.weather?.temperature, 0);
  assert.equal(first.stale, false);
  assert.equal(calls, 1);

  now += 11 * 60_000;
  const fallback = await lookup("Islamabad");
  assert.equal(fallback.stale, true);
  assert.equal(fallback.weather?.fetchedAt, first.weather?.fetchedAt);
  assert.deepEqual(await lookup("Islamabad"), fallback);
  assert.equal(calls, 2);

  now += 60 * 60_000;
  assert.deepEqual(await lookup("Islamabad"), { weather: null, stale: false });
});

test("weather rejects provider fallback outside Pakistan", async () => {
  const lookup = createWeatherLookup(async () =>
    Response.json({
      nearest_area: [
        { country: [{ value: "Germany" }], areaName: [{ value: "Berlin" }] },
      ],
      current_condition: [{ temp_C: "0", weatherDesc: [{ value: "Clear" }] }],
    }),
  );
  assert.deepEqual(await lookup("Islamabad"), { weather: null, stale: false });
});

test("weather bounds the cache when all coordinate requests are pending", async () => {
  let release: (() => void) | undefined;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  let time = 0;
  let requests = 0;
  const lookup = createWeatherLookup(
    async () => {
      requests++;
      await waiting;
      return new Response("{}", {
        headers: { "Content-Type": "application/json" },
      });
    },
    () => time,
  );
  const pending = [];
  for (let index = 0; index < 128; index++) {
    pending.push(lookup(`${30 + index / 1000},70`));
    time += 1101;
  }
  assert.deepEqual(await lookup("31.000,70.000"), {
    weather: null,
    stale: false,
  });
  assert.equal(requests, 128);
  release?.();
  await Promise.all(pending);
});

test("weather evicts failed entries before fresh cached results", async () => {
  let time = 0;
  let calls = 0;
  const lookup = createWeatherLookup(
    async () => {
      calls++;
      if (calls === 1)
        return Response.json({
          nearest_area: [
            {
              country: [{ value: "Pakistan" }],
              areaName: [{ value: "Islamabad" }],
            },
          ],
          current_condition: [
            { temp_C: "20", weatherDesc: [{ value: "Clear" }] },
          ],
        });
      return new Response(null, { status: 503 });
    },
    () => time,
  );
  const original = await lookup("Islamabad");
  for (let index = 0; index < 127; index++) {
    await lookup(`${30 + index / 1000},70`);
    time += 1101;
  }
  await lookup("31,70");
  assert.deepEqual(await lookup("Islamabad"), original);
  assert.equal(calls, 129);
});
