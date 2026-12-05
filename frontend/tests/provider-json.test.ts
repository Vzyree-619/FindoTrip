import assert from "node:assert/strict";
import { test } from "node:test";
import { readProviderJson } from "../app/lib/provider-json.server.ts";

test("provider error bodies are cancelled without being consumed", async () => {
  let cancelled = false;
  let reads = 0;
  const body = new ReadableStream({
    pull() {
      reads++;
    },
    cancel() {
      cancelled = true;
    },
  });
  await assert.rejects(
    readProviderJson(new Response(body, { status: 503 })),
    /Provider unavailable/,
  );
  assert.equal(cancelled, true);
  assert.equal(reads, 0);
});
