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
