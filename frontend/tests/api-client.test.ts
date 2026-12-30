import assert from "node:assert/strict";
import { createServer, type RequestListener, type Server } from "node:http";
import { once } from "node:events";
import { test } from "node:test";
import {
  ApiResponseError,
  ApiUnavailableError,
  createApiClient,
} from "../app/lib/api-client.ts";

async function withServer(
  handler: RequestListener,
  run: (origin: string) => Promise<void>,
) {
  const server: Server = createServer(handler);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
}

test("client calls the fixed API path and forwards only the explicit SSR cookie", async () => {
  await withServer(
    (request, response) => {
      assert.equal(request.url, "/api/v1/health/live");
      assert.equal(request.headers.cookie, "session=example-test-token");
      assert.equal(request.headers.accept, "application/json");
      response.setHeader("Content-Type", "application/json");
      response.end(
        JSON.stringify({
          data: { status: "ok", service: "findotrip-api", version: "0.1.0" },
          request_id: "test-request",
        }),
      );
    },
    async (origin) => {
      const result = await createApiClient({
        origin,
        cookie: "session=example-test-token",
      }).live();
      assert.equal(result.data.status, "ok");
      assert.equal(result.request_id, "test-request");
    },
  );
});

test("503 preserves safe code and request ID without exposing raw backend error content", async () => {
  await withServer(
    (_request, response) => {
      response.writeHead(503, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          error: {
            code: "DEPENDENCY_UNAVAILABLE",
            message: "private database diagnostic",
            request_id: "failed-request",
          },
        }),
      );
    },
    async (origin) => {
      await assert.rejects(
        createApiClient({ origin }).ready(),
        (error: unknown) => {
          assert(error instanceof ApiResponseError);
          assert.equal(error.status, 503);
          assert.equal(error.requestId, "failed-request");
          assert.equal(error.code, "DEPENDENCY_UNAVAILABLE");
          assert(!error.message.includes("private"));
          return true;
        },
      );
    },
  );
});

test("successful HTML or malformed JSON data is not reported as a healthy backend", async () => {
  for (const body of [
    "<html>Error</html>",
    JSON.stringify({ data: { status: "ok" } }),
  ]) {
    await withServer(
      (_request, response) => {
        response.end(body);
      },
      async (origin) => {
        await assert.rejects(
          createApiClient({ origin }).live(),
          (error: unknown) =>
            error instanceof ApiResponseError &&
            error.code === "INVALID_RESPONSE",
        );
      },
    );
  }
});

test("backend redirects are rejected before a session cookie can reach another origin", async () => {
  let leakedRequests = 0;
  await withServer(
    (_request, response) => {
      leakedRequests++;
      response.end("unexpected");
    },
    async (destination) => {
      await withServer(
        (_request, response) => {
          response.writeHead(302, { location: destination });
          response.end();
        },
        async (origin) => {
          await assert.rejects(
            createApiClient({ origin, cookie: "session=private" }).live(),
            ApiUnavailableError,
          );
          assert.equal(leakedRequests, 0);
        },
      );
    },
  );
});

test("hanging API requests have a bounded deadline", async () => {
  await withServer(
    () => {},
    async (origin) => {
      await assert.rejects(
        createApiClient({ origin, timeoutMs: 50 }).ready(),
        ApiUnavailableError,
      );
    },
  );
});

test("API origin rejects credentialed URLs and paths", () => {
  for (const origin of [
    "file:///tmp/api",
    "http://user:password@127.0.0.1",
    "http://127.0.0.1/arbitrary",
    "http://127.0.0.1/?target=evil",
  ]) {
    assert.throws(() => createApiClient({ origin }));
  }
});

test("native bearer transport reads current token per request and never sends cookies", async () => {
  const tokens: string[] = [];
  let token = "first-access-token";
  await withServer(
    (request, response) => {
      tokens.push(request.headers.authorization ?? "");
      assert.equal(request.headers.cookie, undefined);
      response.setHeader("Content-Type", "application/json");
      response.end(
        JSON.stringify({
          data: { status: "ok", service: "findotrip-api", version: "0.1.0" },
          request_id: "native-test",
        }),
      );
    },
    async (origin) => {
      const client = createApiClient({ origin, accessToken: () => token });
      await client.live();
      token = "rotated-access-token";
      await client.live();
    },
  );
  assert.deepEqual(tokens, [
    "Bearer first-access-token",
    "Bearer rotated-access-token",
  ]);
  assert.throws(() =>
    createApiClient({
      origin: "https://example.test",
      cookie: "session=x",
      accessToken: () => "token",
    }),
  );
});

test("native identity uses JSON bodies, token rotation and safe typed DTOs", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  let current = "first-access-token";
  const client = createApiClient({
    origin: "https://api.example.test",
    accessToken: () => current,
    fetch: async (url, init) => {
      calls.push({ url: String(url), init: init! });
      return new Response(
        JSON.stringify({
          data: {
            id: "user-id",
            email: "a@example.test",
            display_name: "Person",
            email_verified: true,
            is_admin: false,
            capabilities: [],
            preferences: { language: "en", marketing: false },
          },
          request_id: "test-id",
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    },
  });
  await client.updateProfile({
    display_name: "Person",
    language: "en",
    marketing: false,
  });
  current = "rotated-access-token";
  await client.me();
  assert.equal(calls[0].init.method, "PATCH");
  assert.equal(calls[0].init.credentials, "omit");
  assert.equal(JSON.parse(String(calls[0].init.body)).display_name, "Person");
  assert.equal(
    new Headers(calls[1].init.headers).get("authorization"),
    "Bearer rotated-access-token",
  );
  assert(!new Headers(calls[1].init.headers).has("cookie"));
});
test("web mutation client forwards explicit CSRF token and rejects malformed identity", async () => {
  const client = createApiClient({
    origin: "https://api.example.test",
    cookie: "findotrip_session=test",
    csrfToken: () => "csrf-token",
    fetch: async (_url, init) => {
      assert.equal(
        new Headers(init?.headers).get("X-CSRF-Token"),
        "csrf-token",
      );
      assert.equal(init?.method, "POST");
      return new Response(
        JSON.stringify({
          data: { message: "Signed out" },
          request_id: "test-id",
        }),
      );
    },
  });
  await client.logout();
  const malformed = createApiClient({
    origin: "https://api.example.test",
    fetch: async () =>
      new Response(
        JSON.stringify({
          data: { id: "missing-required-fields" },
          request_id: "test-id",
        }),
      ),
  });
  await assert.rejects(
    malformed.me(),
    (e: unknown) =>
      e instanceof ApiResponseError && e.code === "INVALID_RESPONSE",
  );
});

test("native media upload sends bytes without a DOM File or ambient cookies", async () => {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const client = createApiClient({
    origin: "https://api.example.test",
    accessToken: () => "native-access",
    fetch: async (url, init) => {
      assert.equal(
        String(url),
        "https://api.example.test/api/v1/media/media-id/content",
      );
      assert.equal(init?.method, "PUT");
      assert.equal(init?.body, bytes);
      assert.equal(init?.credentials, "omit");
      assert.equal(
        new Headers(init?.headers).get("content-type"),
        "application/octet-stream",
      );
      assert(!new Headers(init?.headers).has("cookie"));
      return new Response(
        JSON.stringify({
          data: {
            id: "media-id",
            purpose: "listing_image",
            content_type: "image/png",
            status: "uploaded",
            size: 4,
          },
          request_id: "test-request",
        }),
      );
    },
  });
  assert.equal(
    (await client.uploadBytes("media-id", bytes)).data.status,
    "uploaded",
  );
});
test("catalog client rejects malformed listing pages and keeps query paths fixed", async () => {
  const client = createApiClient({
    origin: "https://api.example.test",
    fetch: async (url) => {
      assert.equal(
        String(url),
        "https://api.example.test/api/v1/catalog?kind=tour&city=Hunza",
      );
      return new Response(
        JSON.stringify({
          data: {
            items: ["invalid"],
            total: 1,
            page: 1,
            per_page: 12,
            has_more: false,
          },
          request_id: "test-request",
        }),
      );
    },
  });
  await assert.rejects(
    client.catalog("kind=tour&city=Hunza"),
    (e) => e instanceof ApiResponseError && e.code === "INVALID_RESPONSE",
  );
});

test("native availability sends UTC instants and retains decimal-string quote totals", async () => {
  const snapshot = {
    listing_id: "listing",
    listing_revision: 2,
    state: "available",
    resource_id: "vehicle",
    start: "2026-11-10T05:00:00Z",
    end: "2026-11-10T06:00:00Z",
    quantity: 1,
    available_units: 1,
    configuration_version: 3,
    timezone: "Asia/Karachi",
    currency: "PKR",
    lines: [],
    total_minor: "1000000000000",
  };
  const client = createApiClient({
    origin: "https://api.example.test",
    accessToken: () => "native-token",
    fetch: async (url, init) => {
      assert.equal(
        String(url),
        "https://api.example.test/api/v1/listings/listing/quotes",
      );
      assert.equal(init?.credentials, "omit");
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer native-token",
      );
      const body = JSON.parse(String(init?.body));
      assert.equal(body.start, "2026-11-10T05:00:00Z");
      assert(!("total_minor" in body));
      return new Response(
        JSON.stringify({
          data: {
            id: "quote",
            configuration_version: 3,
            current_configuration_version: 3,
            configuration_changed: false,
            expires_at: "2026-11-10T05:05:00Z",
            snapshot,
          },
          request_id: "test",
        }),
      );
    },
  });
  assert.equal(
    (
      await client.createQuote("listing", {
        resource_id: "vehicle",
        start: snapshot.start,
        end: snapshot.end,
        quantity: 1,
      })
    ).data.snapshot.total_minor,
    "1000000000000",
  );
});
test("malformed availability and expired quotes do not become successful results", async () => {
  const client = createApiClient({
    origin: "https://api.example.test",
    fetch: async () =>
      new Response(
        JSON.stringify({ data: { state: "available" }, request_id: "test" }),
      ),
  });
  await assert.rejects(
    client.availability("listing", {
      resource_id: "room",
      start: "2026-11-10",
      end: "2026-11-11",
      quantity: 1,
    }),
    (e) => e instanceof ApiResponseError && e.code === "INVALID_RESPONSE",
  );
  const expired = createApiClient({
    origin: "https://api.example.test",
    fetch: async () =>
      new Response(
        JSON.stringify({
          error: {
            code: "QUOTE_EXPIRED",
            message: "safe",
            request_id: "request",
          },
        }),
        { status: 410 },
      ),
  });
  await assert.rejects(
    expired.quote("old"),
    (e) =>
      e instanceof ApiResponseError &&
      e.status === 410 &&
      e.code === "QUOTE_EXPIRED",
  );
});

test("overview transport rejects missing days, invalid dates and contradictory counts", async () => {
  const days = Array.from({ length: 7 }, (_, index) => ({
    date: `2026-01-0${index + 1}`,
    holds: 3,
    submitted: 2,
    confirmed: 1,
    properties: 1,
    vehicles: 0,
    tours: 2,
  }));
  const queues = {
    submitted_providers: 1,
    submitted_listings: 0,
    open_tickets: 4,
    new_inquiries: 1,
    pending_reviews: 2,
  };
  const data = { as_of: "2026-01-07T12:34:00+05:00", days, queues, recent: [] };
  const read = (body: unknown) =>
    createApiClient({
      origin: "https://api.example.test",
      fetch: async (url) => {
        assert.equal(
          String(url),
          "https://api.example.test/api/v1/admin/overview?days=7",
        );
        return Response.json({ data: body, request_id: "test" });
      },
    }).adminOverview();
  assert.deepEqual((await read(data)).data, data);
  for (const bad of [
    { ...data, queues: { ...queues, open_tickets: -1 } },
    { ...data, queues: { ...queues, pending_reviews: undefined } },
    { ...data, days: days.slice(1) },
    { ...data, days: [...days].reverse() },
    { ...data, days: [{ ...days[0], date: "2026-02-30" }, ...days.slice(1)] },
    { ...data, days: [{ ...days[0], holds: 5 }, ...days.slice(1)] },
    { ...data, recent: [{ id: "missing-fields" }] },
  ]) {
    await assert.rejects(
      read(bad),
      (error: unknown) =>
        error instanceof ApiResponseError && error.code === "INVALID_RESPONSE",
    );
  }
});

test("provider applications encode the review position and reject malformed pages", async () => {
  const entry = {
    id: "demo",
    user_id: "owner",
    capability: "tour_guide",
    legal_name: "Fixture",
    business_name: "Demo",
    phone: "",
    address: "",
    status: "submitted",
    updated_at: "2026-11-01T10:00:00Z",
    history: [],
  };
  let body: unknown = {
    data: [entry],
    next_before: "following",
    request_id: "fixture",
  };
  const client = createApiClient({
    origin: "https://api.example.test",
    fetch: async (url) => {
      assert.equal(
        String(url),
        "https://api.example.test/api/v1/admin/enrollments?status=submitted&before=fixture%26other%3D123&limit=12",
      );
      return Response.json(body);
    },
  });
  const list = () =>
    client.adminEnrollments({
      status: "submitted",
      before: "fixture&other=123",
      limit: 12,
    });
  assert.equal((await list()).next_before, "following");
  for (const incorrect of [
    { data: [entry], next_before: 30 },
    { data: [], next_before: "loop" },
    { data: [{ ...entry, updated_at: "unknown" }], next_before: null },
    { data: [{ ...entry, history: [{}] }], next_before: null },
  ]) {
    body = { request_id: "fixture", ...incorrect };
    await assert.rejects(
      list(),
      (e: unknown) =>
        e instanceof ApiResponseError && e.code === "INVALID_RESPONSE",
    );
  }
});

test("finance pages are scoped and cannot substitute another section, drop timestamps, or lose precision", async () => {
  const transfer = {
    provider_id: "p",
    id: "t",
    amount_minor: "9007199254740993",
    debit: "d",
    credit: "c",
    created_at: "2026-11-01T10:00:00Z",
  };
  const statement = {
    admin: false,
    currency: "PKR",
    available_minor: transfer.amount_minor,
    reserved_minor: "0",
    can_request_payout: true,
    transfers: [transfer],
    payouts: [],
    disputes: [],
  };
  const data = {
    statement,
    as_of: transfer.created_at,
    commission_minor: "0",
    pending_payouts: 0,
    open_disputes: 0,
    next_before: null,
  };
  const read = (response: unknown) =>
    createApiClient({
      origin: "https://api.example.test",
      fetch: async (url) => {
        const u = new URL(String(url));
        assert.equal(u.pathname, "/api/v1/finance/statement");
        assert.equal(u.searchParams.get("before"), "demo&mine=false");
        assert.deepEqual(u.searchParams.getAll("mine"), ["true"]);
        return Response.json({ data: response, request_id: "example" });
      },
    }).financePage("ledger", { mine: true, before: "demo&mine=false" });
  assert.equal(
    (await read(data)).data.statement.available_minor,
    transfer.amount_minor,
  );
  for (const broken of [
    { ...data, as_of: "yesterday" },
    { ...data, commission_minor: 0 },
    { ...data, pending_payouts: -1 },
    { ...data, next_before: "unexpected" },
    {
      ...data,
      statement: { ...statement, admin: true, can_request_payout: false },
    },
    {
      ...data,
      statement: {
        ...statement,
        transfers: [{ ...transfer, created_at: undefined }],
      },
    },
    {
      ...data,
      statement: {
        ...statement,
        transfers: [],
        disputes: [{ booking_id: "b", reason: "reason", provider_id: "p" }],
      },
    },
  ])
    await assert.rejects(
      read(broken),
      (error) =>
        error instanceof ApiResponseError && error.code === "INVALID_RESPONSE",
    );
});
