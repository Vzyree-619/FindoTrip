import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createApiClient } from "../../packages/api-client/src/index.ts";

export async function listenForChanges(url, cookie, signal) {
  const response = await fetch(url, { headers: { Cookie: cookie }, signal });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /^text\/event-stream/);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffered = "";
  const next = async () => {
    for (;;) {
      let delimiter;
      while ((delimiter = buffered.indexOf("\n\n")) < 0) {
        const chunk = await reader.read();
        assert.equal(chunk.done, false);
        buffered += chunk.value;
        assert(buffered.length < 4096);
      }
      const event = buffered.slice(0, delimiter);
      buffered = buffered.slice(delimiter + 2);
      if (event.startsWith(":")) continue;
      // A change event should carry a cursor and a refetch instruction only.
      const fields = event.split("\n").toSorted();
      assert.equal(fields.length, 3);
      assert.equal(fields[0], "data: refetch");
      assert.equal(fields[1], "event: changed");
      assert(/^id: \d+$/.test(fields[2]));
      return fields[2].slice(4);
    }
  };
  return { initial: await next(), next };
}

export function checkChatBudget(delays, conversations) {
  assert.equal(delays.length, 24);
  const p95 = delays.toSorted((a, b) => a - b)[
    Math.ceil(delays.length * 0.95) - 1
  ];
  console.log(
    `Chat stream load: ${delays.length} listeners, ${conversations} conversation${conversations === 1 ? "" : "s"}, p95 ${p95.toFixed(1)} ms`,
  );
  assert(
    p95 <= 4000,
    `Chat invalidation p95 ${p95.toFixed(1)} ms exceeds 4,000 ms`,
  );
}

async function session(page) {
  const cookies = await page.context().cookies(page.url());
  assert(cookies.length);
  return cookies.map(({ name, value }) => name + "=" + value).join("; ");
}

// Reuse the six real bookings from the browser journey. Each pair belongs to
// one provider. Never seed memberships or assume staff can act as a member.
export async function checkConversationLoad({
  bookings,
  customerPage,
  traveler,
  origins,
  recordedCursor,
}) {
  assert.equal(bookings.length, 6);
  assert.equal(new Set(bookings.map((b) => b.providerPage)).size, 3);
  const buyer = await session(customerPage);
  const rooms = await Promise.all(
    bookings.map(async ({ id, providerPage }) => {
      const seller = await session(providerPage);
      const chat = (await traveler.openConversation(id)).data.message;
      return {
        seller,
        chat,
        providerPage,
        path: "/api/v1/conversations/" + chat + "/events",
        draft: {
          action: "send",
          client_message_id: randomUUID(),
          body: "Booking check " + randomUUID(),
        },
      };
    }),
  );
  assert.equal(new Set(rooms.map((r) => r.chat)).size, 6);
  const cancel = new AbortController();
  const signal = AbortSignal.any([cancel.signal, AbortSignal.timeout(15_000)]);
  try {
    const listeners = await Promise.all(
      rooms.flatMap((room) =>
        origins.flatMap((origin) =>
          [buyer, room.seller].map(async (cookie) => ({
            room,
            ...(await listenForChanges(origin + room.path, cookie, signal)),
          })),
        ),
      ),
    );
    const providers = new Set(rooms.map((r) => r.seller));
    assert.equal(providers.size, 3);
    for (const room of rooms) {
      for (const cookie of providers) {
        if (cookie === room.seller) continue;
        await Promise.all(
          origins.map(async (origin) => {
            const denied = await fetch(origin + room.path, {
              headers: { Cookie: cookie },
              signal,
            });
            assert.equal(denied.status, 404);
            await denied.body?.cancel();
          }),
        );
      }
    }
    const start = performance.now();
    const [sent, delivered] = await Promise.all([
      Promise.all(rooms.map((r) => traveler.chatCommand(r.chat, r.draft))),
      Promise.all(
        listeners.map(async ({ room, initial, next }) => {
          const cursor = await next();
          assert.notEqual(cursor, initial);
          return { room, cursor, elapsed: performance.now() - start };
        }),
      ),
    ]);
    checkChatBudget(
      delivered.map((d) => d.elapsed),
      rooms.length,
    );
    // Read the committed sequence independently of the stream. Six simultaneous
    // notifications must not be mistaken for one global broadcast.
    for (const [i, room] of rooms.entries()) {
      const cursor = recordedCursor(room.chat);
      const updates = delivered.filter((d) => d.room === room);
      assert.equal(updates.length, 4);
      assert(updates.every((update) => update.cursor === cursor));
      assert.equal(
        (await traveler.chatCommand(room.chat, room.draft)).data.id,
        sent[i].data.id,
      );
      const provider = createApiClient({
        origin: origins[i % 2],
        cookie: room.seller,
      });
      const messages = (await provider.messages(room.chat)).data;
      assert.equal(messages.length, 1);
      assert.equal(messages[0].id, sent[i].data.id);
      assert(messages[0].body === room.draft.body);
      assert.equal(recordedCursor(room.chat), cursor);
    }
  } finally {
    cancel.abort();
  }
}
