import assert from "node:assert/strict";
import { test } from "node:test";
import { createRateLookup } from "../app/lib/exchange-rate.server.ts";

test("rate lookup shares a PKR table and expires fallback using the provider date", async () => {
  const hour = 60 * 60_000;
  const publishedAt = Date.parse("2026-11-17T00:00:00Z");
  let now = publishedAt + hour;
  let calls = 0;
  const lookup = createRateLookup(
    async () => {
      calls += 1;
      if (calls > 1) return new Response(null, { status: 429 });
      return Response.json({
        result: "success",
        base_code: "PKR",
        time_last_update_unix: publishedAt / 1000,
        time_next_update_unix: (publishedAt + 24 * hour) / 1000,
        rates: { USD: 0.0035, GBP: 0.0028, EUR: 0.003, AED: 0.013, SAR: 0.013 },
      });
    },
    () => now,
  );
  const [usd, aed] = await Promise.all([lookup("USD"), lookup("AED")]);
  assert.equal(usd?.rate, 0.0035);
  assert.equal(aed?.rate, 0.013);
  assert.equal(usd?.stale, false);
  assert.equal(calls, 1);
  now = publishedAt + 25 * hour;
  assert.deepEqual(await lookup("USD"), { ...usd, stale: true });
  assert.deepEqual(await lookup("USD"), { ...usd, stale: true });
  assert.equal(calls, 2);
  now = publishedAt + 72 * hour;
  assert.equal(await lookup("USD"), null);
});
