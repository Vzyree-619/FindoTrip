import assert from "node:assert/strict";
import { createServer, get } from "node:http";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function asset(origin, path, accept) {
  // fetch would transparently inflate the body, obscuring what went over HTTP.
  const headers = accept ? { "Accept-Encoding": accept } : {};
  const [response] = await once(get(origin + path, { headers }), "response");
  const chunks = [];
  for await (const part of response) chunks.push(part);
  return {
    status: response.statusCode,
    headers: response.headers,
    body: Buffer.concat(chunks),
  };
}

async function checkDiscoveryDelivery(origin) {
  const response = await fetch(origin + "/");
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-encoding"), null);
  const assets = new Set(
    [...html.matchAll(/(?:href|src)="(\/assets\/[\w.-]+)"/g)].map(
      ([, url]) => url,
    ),
  );
  assert(assets.size > 0);
  const budget = {
    js: 105 * 1024,
    css: 10 * 1024,
    woff2: 40 * 1024,
    svg: 4 * 1024,
  };
  const sizes = { js: 0, css: 0, woff2: 0, svg: 0 };
  for (const path of assets) {
    assert.doesNotMatch(
      path,
      /\/(?:admin-|dashboard-|catalog-|workspace-|symbol-)/,
    );
    const resource = await asset(origin, path, "gzip, deflate, br, zstd");
    assert.equal(resource.status, 200);
    assert.match(resource.headers["cache-control"], /immutable/);
    const ext = path.split(".").at(-1);
    assert(Object.hasOwn(sizes, ext), "Set a delivery budget for " + ext);
    sizes[ext] += resource.body.length;
  }
  for (const [ext, limit] of Object.entries(budget)) {
    assert(
      sizes[ext] > 0 && sizes[ext] <= limit,
      `${ext} used ${sizes[ext]} bytes, expected 1–${limit}`,
    );
  }
  const css = [...assets].find((url) => url.endsWith(".css"));
  const original = await asset(origin, css);
  assert.equal(original.headers["content-encoding"], undefined);
  for (const [accept, encoding, decode] of [
    ["br, gzip", "br", brotliDecompressSync],
    ["gzip, deflate, br, zstd", "br", brotliDecompressSync],
    ["br;q=0.4, gzip;q=0.8", "gzip", gunzipSync],
    ["br;q=0, *;q=1", "gzip", gunzipSync],
    ["br;q=0, gzip", "gzip", gunzipSync],
    ["identity, gzip;q=0.2", undefined, (value) => value],
  ]) {
    const variant = await asset(origin, css + "?v=1", accept);
    assert.equal(variant.status, 200);
    assert.match(variant.headers.vary, /Accept-Encoding/i);
    assert.match(variant.headers["content-type"], /^text\/css/);
    assert.equal(variant.headers["content-encoding"], encoding);
    if (encoding) {
      assert(variant.body.length < original.body.length);
      assert.notEqual(variant.headers.etag, original.headers.etag);
    }
    assert.deepEqual(decode(variant.body), original.body);
  }
  assert.equal((await asset(origin, css, "identity;q=0, *;q=0")).status, 406);
}
async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server.address().port;
}
async function close(server) {
  server.closeAllConnections();
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
}
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exit = once(child, "exit");
  child.kill("SIGTERM");
  const force = setTimeout(() => child.kill("SIGKILL"), 5000);
  try {
    await exit;
  } finally {
    clearTimeout(force);
  }
}

for (const mode of ["development", "production"]) {
  test(
    `${mode} proxy preserves JSON, credentials and streaming, and fails safely`,
    { timeout: 30000 },
    async () => {
      const healthCookies = [];
      const socialRequests = [];
      const upstream = createServer((request, response) => {
        const requestId = "proxy-test";
        if (request.url.startsWith("/api/v1/health/")) {
          healthCookies.push(request.headers.cookie);
        }
        if (request.url === "/api/v1/health/ready") {
          response.setHeader("Content-Type", "application/json");
          response.end(
            JSON.stringify({
              data: { status: "ready", database: "up", schema_version: "18" },
              request_id: requestId,
            }),
          );
          return;
        }
        if (request.url === "/api/v1/auth/social") {
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify({ google: true, facebook: false }));
          return;
        }
        if (
          [
            "/api/v1/auth/social/enrollment/verify",
            "/api/v1/auth/social/mfa",
          ].includes(request.url)
        ) {
          const cookie = request.url.endsWith("/mfa")
            ? "findotrip_social_mfa"
            : "findotrip_social_enrollment";
          response.setHeader("Content-Type", "application/json");
          if (request.headers.cookie !== cookie + "=fixture") {
            response.statusCode = 400;
            response.end(
              JSON.stringify({ error: { code: "INVALID_SOCIAL_ENROLLMENT" } }),
            );
          } else {
            response.setHeader(
              "Set-Cookie",
              "findotrip_session=verified; Path=/; HttpOnly",
            );
            response.end(
              JSON.stringify({ data: { message: "Email verified." } }),
            );
          }
          return;
        }
        if (request.url === "/api/v1/auth/social/google/start") {
          let body = "";
          request.setEncoding("utf8");
          request.on("data", (chunk) => (body += chunk));
          request.on("end", () => {
            socialRequests.push({
              body: JSON.parse(body),
              cookie: request.headers.cookie,
              csrf: request.headers["x-csrf-token"],
            });
            response.writeHead(303, {
              Location:
                "https://accounts.google.com/o/oauth2/v2/auth?state=fixture",
              "Set-Cookie":
                "findotrip_social=fixture; Path=/api/v1/auth/social; HttpOnly; SameSite=Lax",
            });
            response.end();
          });
          return;
        }
        if (request.url === "/api/v1/auth/login") {
          let body = "";
          request.setEncoding("utf8");
          request.on("data", (chunk) => (body += chunk));
          request.on("end", () => {
            const input = JSON.parse(body);
            response.setHeader("Content-Type", "application/json");
            if (
              input.email === "mfa@example.test" &&
              input.mfa_code !== "123456"
            ) {
              response.statusCode = 401;
              response.end(JSON.stringify({ error: { code: "MFA_REQUIRED" } }));
            } else {
              response.end(JSON.stringify({ data: {} }));
            }
          });
          return;
        }
        if (request.url === "/api/v1/admin/promotions") {
          response.setHeader("Content-Type", "application/json");
          if (request.headers.cookie !== "session=admin") {
            response.statusCode = 403;
            response.end(JSON.stringify({ error: { code: "FORBIDDEN" } }));
          } else if (request.method === "POST") {
            let body = "";
            request.setEncoding("utf8");
            request.on("data", (chunk) => (body += chunk));
            request.on("end", () => {
              const input = JSON.parse(body);
              assert.equal(input.code, "WEB-10");
              assert.equal(input.discount_bps, 1000);
              assert.equal(input.min_total_minor, "20050");
              assert.equal(input.starts_at, "2030-01-01T09:00:00+05:00");
              response.end(JSON.stringify({ data: { code: input.code } }));
            });
          } else {
            response.end(
              JSON.stringify({
                data: {
                  items: [
                    {
                      code: "FIXTURE-10",
                      listing_id: null,
                      discount_bps: 1000,
                      min_total_minor: "0",
                      starts_at: "2030-01-01T04:00:00Z",
                      ends_at: "2030-01-02T04:00:00Z",
                      total_limit: 5,
                      customer_limit: 1,
                      enabled: true,
                      held: 1,
                      redeemed: 2,
                    },
                  ],
                  next_after: null,
                },
              }),
            );
          }
          return;
        }
        if (request.url === "/api/v1/me/mfa") {
          response.setHeader("Content-Type", "application/json");
          response.end(
            JSON.stringify({
              data: {
                available: true,
                enabled: request.headers.cookie === "session=second",
              },
            }),
          );
          return;
        }
        if (request.url === "/api/v1/me/mfa/setup") {
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify({ data: { secret: "FIXTURESETUPKEY" } }));
          return;
        }
        if (
          ["/api/v1/me/mfa/confirm", "/api/v1/me/mfa/recovery"].includes(
            request.url,
          )
        ) {
          response.setHeader("Content-Type", "application/json");
          response.end(
            JSON.stringify({
              data: { recovery_codes: ["fixture-recovery-code"] },
            }),
          );
          return;
        }
        if (request.url === "/api/v1/me") {
          const cookie = request.headers.cookie;
          const user =
            cookie === "session=first"
              ? "First SSR Traveler"
              : cookie === "session=second"
                ? "Second SSR Traveler"
                : null;
          response.setHeader("Content-Type", "application/json");
          if (!user) {
            response.statusCode = 401;
            response.end(
              JSON.stringify({
                error: {
                  code: "UNAUTHORIZED",
                  message: "Sign in.",
                  request_id: requestId,
                },
              }),
            );
          } else {
            response.end(
              JSON.stringify({
                data: {
                  id: user,
                  email: "fixture@example.test",
                  display_name: user,
                  email_verified: true,
                  is_admin: false,
                  capabilities: [],
                  preferences: {
                    language: "en",
                    marketing: false,
                    appearance: "system",
                  },
                },
                request_id: requestId,
              }),
            );
          }
          return;
        }
        if (
          ["/api/v1/me/sessions", "/api/v1/me/enrollments"].includes(
            request.url,
          )
        ) {
          response.setHeader("Content-Type", "application/json");
          response.end(JSON.stringify({ data: [], request_id: requestId }));
          return;
        }
        if (request.url === "/api/v1/catalog") {
          response.setHeader("Content-Type", "application/json");
          response.end(
            JSON.stringify({
              data: {
                items: [],
                total: 0,
                page: 1,
                per_page: 12,
                has_more: false,
              },
              request_id: requestId,
            }),
          );
          return;
        }
        if (request.url === "/api/v1/stream-probe") {
          response.writeHead(200, {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-store",
          });
          response.write("event: probe\ndata: first\n\n");
          setTimeout(() => response.end("event: probe\ndata: second\n\n"), 600);
          return;
        }
        if (request.url === "/api/v1/header-probe") {
          response.setHeader("Content-Type", "application/json");
          response.end(
            JSON.stringify({
              authorization: request.headers.authorization,
              cookie: request.headers.cookie,
            }),
          );
          return;
        }
        response.setHeader("Content-Type", "application/json");
        response.end(
          JSON.stringify({
            data: {
              status: "ok",
              service: "proxy-test-only",
              version: "0.1.0",
            },
            request_id: "proxy-test",
          }),
        );
      });
      const upstreamPort = await listen(upstream);
      const reservation = createServer();
      const port = await listen(reservation);
      await close(reservation);
      const args =
        mode === "production"
          ? ["server/index.mjs"]
          : [
              "node_modules/@react-router/dev/bin.js",
              "dev",
              "--host",
              "127.0.0.1",
              "--port",
              String(port),
            ];
      const publicOrigin = `${mode === "production" ? "https" : "http"}://127.0.0.1:${port}`;
      const child = spawn(process.execPath, args, {
        cwd: root,
        env: {
          ...process.env,
          NODE_ENV: mode,
          API_INTERNAL_ORIGIN: `http://127.0.0.1:${upstreamPort}`,
          HOST: "127.0.0.1",
          PORT: String(port),
          WEB_PUBLIC_ORIGIN: publicOrigin,
        },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let output = "";
      child.stdout.on("data", (chunk) => {
        output += chunk;
      });
      child.stderr.on("data", (chunk) => {
        output += chunk;
      });
      let upstreamClosed = false;
      const origin = `http://127.0.0.1:${port}`;
      try {
        let started = false;
        for (let attempt = 0; attempt < 100; attempt++) {
          if (child.exitCode !== null)
            throw new Error(`Frontend exited before startup: ${output}`);
          try {
            const response = await fetch(`${origin}/api/v1/health/live`, {
              signal: AbortSignal.timeout(500),
            });
            if (response.ok) {
              await response.body?.cancel();
              started = true;
              break;
            }
            await response.body?.cancel();
          } catch {
            /* Startup may still be binding the port. */
          }
          await pause(100);
        }
        assert(started, `Frontend did not start: ${output}`);
        if (mode === "production") {
          await checkDiscoveryDelivery(origin);
          const signIn = await fetch(origin + "/login", {
            method: "POST",
            redirect: "manual",
            headers: {
              Origin: publicOrigin,
              "X-Forwarded-Host": "unrelated.example.test",
              "X-Forwarded-Proto": "http",
            },
            body: new URLSearchParams({
              intent: "login",
              email: "fixture@example.test",
              password: "fixture password",
            }),
          });
          assert.equal(signIn.status, 302);
          assert.equal(signIn.headers.get("location"), "/account");
        }
        const mfaSignIn = (code) =>
          fetch(origin + "/login", {
            method: "POST",
            redirect: "manual",
            headers: { Origin: publicOrigin },
            body: new URLSearchParams({
              intent: "login",
              email: "mfa@example.test",
              password: "fixture password",
              ...(code ? { mfa_code: code } : {}),
            }),
          });
        const challenge = await mfaSignIn();
        assert.equal(challenge.status, 401);
        const challengeHtml = await challenge.text();
        assert.match(challengeHtml, /name="mfa_code"/);
        assert.doesNotMatch(challengeHtml, /fixture password/);
        assert.equal(
          (await mfaSignIn("123456")).headers.get("location"),
          "/account",
        );
        const blockedPromotions = await fetch(origin + "/admin/promotions");
        assert.equal(blockedPromotions.status, 403);
        assert.doesNotMatch(await blockedPromotions.text(), /Create promotion/);
        const adminPromotions = await fetch(origin + "/admin/promotions", {
          headers: { Cookie: "session=admin" },
        });
        assert.equal(adminPromotions.status, 200);
        const promotionsHtml = await adminPromotions.text();
        assert.match(promotionsHtml, /FIXTURE-10/);
        assert.match(
          promotionsHtml.replace(/<!--[\s\S]*?-->/g, ""),
          /1 held.*2 redeemed/,
        );
        const createPromotion = await fetch(origin + "/admin/promotions", {
          method: "POST",
          redirect: "manual",
          headers: { Origin: publicOrigin, Cookie: "session=admin" },
          body: new URLSearchParams({
            operation: "create",
            code: "web-10",
            discount: "10",
            minimum: "200.50",
            starts_at: "2030-01-01T09:00",
            ends_at: "2030-01-02T09:00",
            total_limit: "10",
            customer_limit: "1",
          }),
        });
        assert.equal(createPromotion.status, 303);
        assert.equal(
          createPromotion.headers.get("location"),
          "/admin/promotions",
        );
        const socialPage = await fetch(origin + "/login");
        const socialHtml = await socialPage.text();
        assert.match(socialHtml, /Continue with Google/);
        assert.doesNotMatch(socialHtml, /Continue with Facebook/);
        const recovery = await fetch(origin + "/login?social=email-required");
        const recoveryHtml = await recovery.text();
        assert.match(
          recoveryHtml,
          /Your provider did not supply a verified email/,
        );
        assert.match(
          recoveryHtml,
          /href="\/register"[^>]*>create a FindoTrip account/,
        );
        const collision = await fetch(origin + "/login?social=link-required");
        assert.match(await collision.text(), /to link your provider/);
        const enrollmentPage = await fetch(
          origin + "/login?social=verify-email",
        );
        const enrollmentHtml = await enrollmentPage.text();
        assert.match(enrollmentHtml, /Send verification code/);
        assert.match(enrollmentHtml, /Verify email and sign in/);
        const enrollmentProof = await fetch(
          origin + "/login?social=verify-email",
          {
            method: "POST",
            redirect: "manual",
            headers: {
              Origin: publicOrigin,
              Cookie: "findotrip_social_enrollment=fixture",
            },
            body: new URLSearchParams({
              intent: "social-enrollment-verify",
              token: "fixture",
            }),
          },
        );
        assert.equal(enrollmentProof.status, 303);
        assert.equal(enrollmentProof.headers.get("location"), "/workspace");
        assert.match(
          enrollmentProof.headers.get("set-cookie"),
          /findotrip_session=verified/,
        );
        const socialChallenge = await fetch(origin + "/login?social=mfa");
        assert.match(
          await socialChallenge.text(),
          /Authenticator or recovery code/,
        );
        const socialFactor = await fetch(origin + "/login?social=mfa", {
          method: "POST",
          redirect: "manual",
          headers: {
            Origin: publicOrigin,
            Cookie: "findotrip_social_mfa=fixture",
          },
          body: new URLSearchParams({ intent: "social-mfa", token: "123456" }),
        });
        assert.equal(socialFactor.status, 303);
        assert.equal(socialFactor.headers.get("location"), "/workspace");
        assert.match(
          socialFactor.headers.get("set-cookie"),
          /findotrip_session=verified/,
        );
        const socialStart = await fetch(origin + "/login", {
          method: "POST",
          redirect: "manual",
          headers: { Origin: publicOrigin },
          body: new URLSearchParams({
            intent: "social-login",
            provider: "google",
          }),
        });
        assert.equal(socialStart.status, 303);
        assert.equal(
          socialStart.headers.get("location"),
          "https://accounts.google.com/o/oauth2/v2/auth?state=fixture",
        );
        assert.match(
          socialStart.headers.get("set-cookie"),
          /findotrip_social=fixture/,
        );
        healthCookies.length = 0;
        const status = await fetch(origin + "/status", {
          headers: { Cookie: "session=status-test" },
        });
        assert.equal(status.status, 200);
        assert.match(status.headers.get("cache-control"), /no-store/);
        assert.equal(status.headers.get("x-content-type-options"), "nosniff");
        assert.equal(status.headers.get("x-frame-options"), "DENY");
        assert.equal(
          status.headers.get("referrer-policy"),
          "strict-origin-when-cross-origin",
        );
        assert.match(await status.text(), /Schema 18 is ready/);
        assert.deepEqual(healthCookies, [undefined, undefined]);
        const headers = await fetch(`${origin}/api/v1/header-probe`, {
          headers: {
            Authorization: "Bearer proxy-test-token",
            Cookie: "session=proxy-test-cookie",
          },
        });
        assert.deepEqual(await headers.json(), {
          authorization: "Bearer proxy-test-token",
          cookie: "session=proxy-test-cookie",
        });
        const stream = await fetch(`${origin}/api/v1/stream-probe`, {
          signal: AbortSignal.timeout(5000),
        });
        assert.match(stream.headers.get("content-type"), /text\/event-stream/);
        const reader = stream.body.getReader();
        const first = new TextDecoder().decode((await reader.read()).value);
        assert(first.includes("first"));
        assert(
          !first.includes("second"),
          "Proxy buffered the whole event stream",
        );
        let remainder = "";
        for (;;) {
          const next = await reader.read();
          if (next.done) break;
          remainder += new TextDecoder().decode(next.value);
        }
        assert(remainder.includes("second"));
        const firstAccount = await fetch(origin + "/account", {
          headers: { Cookie: "session=first" },
        });
        assert.equal(firstAccount.status, 200);
        assert.match(firstAccount.headers.get("cache-control"), /no-store/);
        const firstHtml = await firstAccount.text();
        assert.match(firstHtml, /First SSR Traveler/);
        assert.doesNotMatch(firstHtml, /Second SSR Traveler/);
        const linkPage = await fetch(origin + "/account", {
          headers: { Cookie: "session=first" },
        });
        const linkHtml = await linkPage.text();
        assert.match(linkHtml, /Link Google/);
        assert.doesNotMatch(linkHtml, /Link Facebook/);
        const linkStart = await fetch(origin + "/account", {
          method: "POST",
          redirect: "manual",
          headers: { Origin: publicOrigin, Cookie: "session=first" },
          body: new URLSearchParams({
            intent: "social-link",
            provider: "google",
            current_password: "fixture password",
            csrf: "fixture-csrf",
          }),
        });
        assert.equal(linkStart.status, 303);
        assert.deepEqual(socialRequests, [
          { body: {}, cookie: "", csrf: undefined },
          {
            body: { password: "fixture password" },
            cookie: "session=first",
            csrf: "fixture-csrf",
          },
        ]);
        assert.match(linkHtml, /Generate setup key/);
        const mfaAccountAction = (intent, fields) =>
          fetch(origin + "/account", {
            method: "POST",
            headers: { Origin: publicOrigin, Cookie: "session=first" },
            body: new URLSearchParams({
              intent,
              csrf: "fixture-csrf",
              current_password: "fixture password",
              ...fields,
            }),
          });
        const setupKey = await mfaAccountAction("mfa-setup", {});
        assert.equal(setupKey.status, 200);
        assert.match(setupKey.headers.get("cache-control"), /no-store/);
        assert.match(await setupKey.text(), /FIXTURESETUPKEY/);
        const confirmed = await mfaAccountAction("mfa-confirm", {
          mfa_code: "123456",
        });
        assert.equal(confirmed.status, 200);
        assert.match(await confirmed.text(), /fixture-recovery-code/);
        const secondAccount = await fetch(origin + "/account", {
          headers: { Cookie: "session=second" },
        });
        assert.equal(secondAccount.status, 200);
        const secondHtml = await secondAccount.text();
        assert.match(secondHtml, /Replace recovery codes/);
        assert.match(secondHtml, /Remove authenticator/);
        assert.match(secondHtml, /Second SSR Traveler/);
        assert.doesNotMatch(secondHtml, /First SSR Traveler/);
        const rotatedCodes = await mfaAccountAction("mfa-recovery", {
          mfa_code: "123456",
        });
        assert.equal(rotatedCodes.status, 200);
        const rotatedHtml = await rotatedCodes.text();
        assert.match(rotatedHtml, /Recovery codes replaced/);
        assert.match(rotatedHtml, /fixture-recovery-code/);
        const publicAccount = await fetch(origin + "/account");
        assert.doesNotMatch(
          await publicAccount.text(),
          /First SSR Traveler|Second SSR Traveler/,
        );
        await close(upstream);
        upstreamClosed = true;
        const outage = await fetch(`${origin}/api/v1/health/live`, {
          signal: AbortSignal.timeout(5000),
        });
        assert.equal(outage.status, 503);
        assert.match(outage.headers.get("cache-control"), /no-store/);
        const failure = await outage.json();
        assert.equal(failure.error.code, "DEPENDENCY_UNAVAILABLE");
        assert.equal(
          failure.error.request_id,
          outage.headers.get("x-request-id"),
        );

        for (const [path, message] of [
          ["/catalog", /listing service is unavailable/i],
          ["/account", /account service is unavailable/i],
        ]) {
          const page = await fetch(origin + path, {
            signal: AbortSignal.timeout(10000),
          });
          assert.equal(page.status, 503);
          assert.match(page.headers.get("cache-control"), /no-store/);
          const html = await page.text();
          assert.match(html, message);
          assert.doesNotMatch(
            html,
            /ECONNREFUSED|First SSR Traveler|Second SSR Traveler/,
          );
        }

        const unavailable = await fetch(origin + "/status");
        assert.equal(unavailable.status, 200);
        assert.match(unavailable.headers.get("cache-control"), /no-store/);
        assert.match(
          await unavailable.text(),
          /Database readiness could not be confirmed/,
        );

        upstream.listen(upstreamPort, "127.0.0.1");
        await once(upstream, "listening");
        upstreamClosed = false;
        const recovered = await fetch(origin + "/catalog");
        assert.equal(recovered.status, 200);
        assert.doesNotMatch(
          await recovered.text(),
          /listing service is unavailable/i,
        );
      } finally {
        await stop(child);
        if (!upstreamClosed) await close(upstream);
      }
    },
  );
}
