import assert from "node:assert/strict";
import { test } from "node:test";
import {
  deliver,
  enqueue,
  pending,
  queuePrefix,
} from "../app/lib/chat-queue.ts";

test("offline message retries keep the original ID and stay in the account and conversation", async () => {
  const items = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
    key: (index) => [...items.keys()][index] ?? null,
  };
  const prefix = queuePrefix("guest", "booking");
  const draft = {
    action: "send" as const,
    client_message_id: "offline-one",
    body: "Meeting point?",
    reply_to: null,
  };
  enqueue(storage, prefix, draft);
  enqueue(storage, queuePrefix("provider", "booking"), {
    ...draft,
    body: "Provider only",
  });
  await assert.rejects(
    deliver(storage, prefix, async () => {
      throw new Error("connection lost");
    }),
  );
  assert.deepEqual(
    pending(storage, prefix).map(([, value]) => value),
    [draft],
  );
  assert.equal(
    await deliver(storage, prefix, async (sent) => {
      assert.deepEqual(sent, draft);
      return new Response(null, { status: 200 });
    }),
    1,
  );
  assert.equal(pending(storage, prefix).length, 0);
  assert.equal(items.size, 1);
});
