// Explicit integration acceptance: needs both checkouts, compiled backend bins and
// TEST_DATABASE_ADMIN_URL. Only uniquely named disposable databases are changed.
import assert from "node:assert/strict";
import { verifyAuditDownload } from "./audit.mjs";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:net";
import { createServer as createHttpServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApiClient } from "../../packages/api-client/src/index.ts";
import {
  checkChatBudget,
  checkConversationLoad,
  listenForChanges,
} from "./chat-load.mjs";
import { checkRequestReports } from "./request-reports.mjs";
import { checkBrowserPersonas } from "./browser-personas.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const backend =
  process.env.BACKEND_ROOT ?? path.resolve(root, "../../findotrip-backend");
const psql = process.env.PSQL_BIN ?? "psql";
const adminUrl = process.env.TEST_DATABASE_ADMIN_URL;
if (!adminUrl)
  throw new Error(
    "Set TEST_DATABASE_ADMIN_URL explicitly; this creates/drops disposable databases",
  );
const url = new URL(adminUrl);
const pgEnv = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || "5432",
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
};
function sql(query, database = pgEnv.PGDATABASE) {
  return execFileSync(psql, ["-X", "-v", "ON_ERROR_STOP=1", "-Atc", query], {
    env: { ...pgEnv, PGDATABASE: database },
    encoding: "utf8",
  }).trim();
}
async function port() {
  const s = createServer().listen(0, "127.0.0.1");
  await once(s, "listening");
  const n = s.address().port;
  await new Promise((r) => s.close(r));
  return n;
}
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exit = once(child, "exit");
  child.kill("SIGTERM");
  const t = setTimeout(() => child.kill("SIGKILL"), 5000);
  try {
    await exit;
  } finally {
    clearTimeout(t);
  }
}
async function wait(url, child) {
  for (let i = 0; i < 200; i++) {
    if (child.exitCode !== null) throw new Error("Acceptance server exited");
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* Server is still starting. */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Acceptance server did not start");
}
for (const mode of ["development", "production"]) {
  test(
    `${mode}: real Rust identity, listing/media lifecycle and SSR`,
    // Audit runs visit the same real routes at three viewport widths. Keep
    // this overall ceiling separate from the individual journey deadlines.
    {
      timeout:
        mode === "production" && process.env.AXE_CORE_PATH
          ? 600_000
          : mode === "production" &&
              (process.env.PLAYWRIGHT_MODULE ||
                Object.keys(process.env).some((key) =>
                  /^FINDOTRIP_.*_LOAD$/.test(key),
                ))
            ? 300_000
            : 120_000,
    },
    async () => {
      const name = `findotrip_e2e_${randomUUID().replaceAll("-", "")}`;
      sql(`CREATE DATABASE ${name}`);
      const dbUrl = new URL(adminUrl);
      dbUrl.pathname = `/${name}`;
      const webOrigin = `http://127.0.0.1:${await port()}`;
      const apiOrigin = `http://127.0.0.1:${await port()}`;
      const mediaRoot = mkdtempSync(
        path.join(tmpdir(), "findotrip-acceptance-media-"),
      );
      const geocoderRequests = [];
      const geocoder = createHttpServer((request, response) => {
        geocoderRequests.push(request.url);
        response.setHeader("Content-Type", "application/json");
        response.end(
          JSON.stringify([
            {
              display_name: "Islamabad, Pakistan",
              lat: "33.6905",
              lon: "73.0505",
              address: { country_code: "pk" },
            },
            {
              display_name: "Foreign result",
              lat: "28",
              lon: "77",
              address: { country_code: "in" },
            },
            {
              display_name: "Outside weather bounds",
              lat: "38.0004",
              lon: "73",
              address: { country_code: "pk" },
            },
          ]),
        );
      }).listen(0, "127.0.0.1");
      await once(geocoder, "listening");
      const env = {
        ...process.env,
        MEDIA_ROOT: mediaRoot,
        MEDIA_DRIVER: "local",
        APP_ENV: "test",
        MAIL_FROM: "",
        RESEND_API_KEY: "",
        INQUIRY_NOTIFY_TO: "",
        DATABASE_URL: dbUrl.toString(),
        APP_PUBLIC_ORIGIN: webOrigin,
        WEB_PUBLIC_ORIGIN: webOrigin,
        PORT: new URL(apiOrigin).port,
        BIND_HOST: "127.0.0.1",
        API_INTERNAL_ORIGIN: apiOrigin,
        GEOCODER_ORIGIN: "http://127.0.0.1:" + geocoder.address().port,
      };
      const bins = path.resolve(
        backend,
        process.env.CARGO_TARGET_DIR || "target",
        "debug",
      );
      const children = [];
      function start(command, args, options) {
        const child = spawn(command, args, {
          ...options,
          stdio: ["ignore", "pipe", "pipe"],
        });
        children.push(child);
        let logs = "";
        child.stdout.on("data", (d) => (logs += d));
        child.stderr.on("data", (d) => (logs += d));
        child.on("exit", (code) => {
          if (code && code !== null)
            process.stderr.write(
              logs.replaceAll(dbUrl.toString(), "[database]"),
            );
        });
        return child;
      }
      const op = (command, email) =>
        execFileSync(path.join(bins, "identity-admin"), [command, email], {
          cwd: backend,
          env,
          encoding: "utf8",
        });
      const mail = (email, kind) => {
        const messages = JSON.parse(op("mailbox", email));
        const m = messages.find((m) => m.subject === `FindoTrip ${kind}`);
        assert(m);
        assert.equal(m.recipient, email);
        assert.match(m.body, /single-use/);
        return m.body.split(/\s+/)[3];
      };
      const form = async (route, fields, cookies = "", origin = webOrigin) =>
        fetch(webOrigin + route, {
          method: "POST",
          redirect: "manual",
          headers: {
            Origin: origin,
            "Content-Type": "application/x-www-form-urlencoded",
            ...(cookies ? { Cookie: cookies } : {}),
          },
          body: new URLSearchParams(fields),
        });
      const publicApi = createApiClient({
        origin: apiOrigin,
        timeoutMs: 10000,
      });
      try {
        execFileSync(path.join(bins, "db"), ["migrate"], {
          cwd: backend,
          env,
          stdio: "pipe",
        });
        const api = start(path.join(bins, "api"), [], { cwd: backend, env });
        await wait(apiOrigin + "/api/v1/health/live", api);
        const args =
          mode === "production"
            ? ["server/index.mjs"]
            : [
                "node_modules/@react-router/dev/bin.js",
                "dev",
                "--host",
                "127.0.0.1",
                "--port",
                new URL(webOrigin).port,
                "--strictPort",
              ];
        const web = start(process.execPath, args, {
          cwd: root,
          env: { ...env, PORT: new URL(webOrigin).port, HOST: "127.0.0.1" },
        });
        await wait(webOrigin + "/login", web);
        for (const [path, heading, action] of [
          ["/about", "About FindoTrip", "/date-search"],
          ["/help", "FindoTrip Help", "/tickets"],
          ["/accessibility", "Accessibility", "/support"],
          ["/currency", "Currency estimator", "/tips"],
          ["/weather", "Travel weather", "/tips"],
          ["/tips", "Travel tips", "/date-search"],
          ["/press", "Press and media", "/contact"],
          ["/team", "The FindoTrip team", "/partners"],
          ["/investors", "Investor inquiries", "/contact"],
          ["/cookies", "Cookies and browser storage", "/account"],
          ["/privacy", "Privacy and account data", "/workspace#privacy"],
        ]) {
          const response = await fetch(webOrigin + path);
          assert.equal(response.status, 200);
          const html = await response.text();
          assert(html.includes(`>${heading}</h1>`));
          assert(html.includes('name="description"'));
          assert(html.includes('<main id="main" tabindex="-1"'));
          assert(html.includes('href="#main"'));
          assert(html.includes(`href="${action}"`));
          assert(html.includes('aria-label="Site information"'));
        }
        assert.equal(
          (await fetch(webOrigin + "/currency?amount=100&currency=XXX")).status,
          422,
        );
        const invalidDestination = await fetch(webOrigin + "/weather?q=%3C");
        assert.equal(invalidDestination.status, 422);
        assert.equal(geocoderRequests.length, 0);
        for (const query of ["Islamabad", "islamabad"]) {
          const destinations = await fetch(webOrigin + "/weather?q=" + query);
          assert.equal(destinations.status, 200);
          assert.equal(destinations.headers.get("cache-control"), "no-store");
          const html = await destinations.text();
          assert.match(html, /href="\/weather\?point=33\.691%2C73\.050"/);
          assert.match(html, /Islamabad, Pakistan/);
          assert.doesNotMatch(html, /Foreign result|Outside weather bounds/);
        }
        assert.deepEqual(geocoderRequests, [
          "/search?q=Islamabad&format=jsonv2&countrycodes=pk&limit=5&addressdetails=1",
        ]);
        assert.equal(
          (await fetch(webOrigin + "/weather?city=unknown")).status,
          422,
        );
        const logo = await fetch(webOrigin + "/brand/FindoTripLogo.png");
        assert.equal(logo.status, 200);
        assert.match(logo.headers.get("content-type"), /^image\/png/);
        assert((await logo.arrayBuffer()).byteLength > 0);
        const sitemap = await fetch(webOrigin + "/sitemap.xml", {
          headers: { "X-Forwarded-Host": "untrusted.example" },
        });
        assert.equal(sitemap.status, 200);
        assert.match(sitemap.headers.get("content-type"), /^application\/xml/);
        const indexXml = await sitemap.text();
        assert(
          indexXml.includes("<loc>" + webOrigin + "/sitemap-pages.xml</loc>"),
        );
        assert(!indexXml.includes("untrusted.example"));
        assert(!indexXml.includes("sitemap-listings.xml"));
        const pages = await fetch(webOrigin + "/sitemap-pages.xml");
        assert.equal(pages.status, 200);
        assert.equal(
          (await fetch(webOrigin + "/sitemap-listings.xml?page=0")).status,
          404,
        );
        const locations = (await pages.text()).match(/<loc>[^<]+<\/loc>/g);
        assert.deepEqual(
          locations,
          [
            "/",
            "/catalog",
            "/contact",
            "/date-search",
            "/about",
            "/careers",
            "/help",
            "/accessibility",
            "/tips",
            "/weather",
            "/currency",
            "/privacy",
            "/press",
            "/team",
            "/investors",
            "/cookies",
          ].map((path) => "<loc>" + webOrigin + path + "</loc>"),
        );
        const robots = await fetch(webOrigin + "/robots.txt");
        assert.equal(robots.status, 200);
        assert.match(robots.headers.get("content-type"), /^text\/plain/);
        const rules = (await robots.text()).split("\n");
        assert(rules.includes("Sitemap: " + webOrigin + "/sitemap.xml"));
        assert(rules.includes("Disallow: /admin"));
        assert(rules.includes("Allow: /api/v1/media/"));
        assert(rules.includes("Disallow: /api/v1/media/uploads"));
        assert(rules.includes("Disallow: /bookings"));
        const email = `${mode}@example.test`;
        const password = "acceptance password 123";
        let r = await form("/register", {
          intent: "register",
          email,
          password,
          display_name: "Acceptance Traveller",
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Check your email/);
        r = await form("/account", {
          intent: "verify",
          token: mail(email, "verify"),
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Email verified/);
        r = await form("/login", { intent: "login", email, password });
        assert.equal(r.status, 302);
        const setCookies = r.headers.getSetCookie();
        assert.equal(setCookies.length, 2);
        assert(setCookies.some((c) => c.includes("HttpOnly")));
        const cookies = setCookies.map((c) => c.split(";")[0]).join("; ");
        const csrf = setCookies
          .find((c) => c.startsWith("findotrip_csrf="))
          .split(";")[0]
          .split("=")[1];
        r = await fetch(webOrigin + "/account", {
          headers: { Cookie: cookies },
        });
        assert.equal(r.status, 200);
        const html = await r.text();
        assert.match(html, /Welcome, Acceptance Traveller/);
        assert.match(html, /Signed-in devices/);
        assert.equal(r.headers.get("cache-control"), "no-store");
        assert(!html.includes("password_hash"));
        r = await form(
          "/account",
          {
            intent: "profile",
            display_name: "Updated Traveller",
            language: "ur",
            csrf,
          },
          cookies,
          "https://attacker.test",
        );
        // React Router's own origin guard rejects before our 403 action guard.
        assert.equal(r.status, 400);
        const unchanged = await fetch(webOrigin + "/api/v1/me", {
          headers: { Cookie: cookies },
        });
        assert.equal(
          (await unchanged.json()).data.display_name,
          "Acceptance Traveller",
        );
        r = await form(
          "/account",
          {
            intent: "profile",
            display_name: "Updated Traveller",
            language: "ur",
            csrf: "0".repeat(64),
          },
          cookies,
        );
        assert.equal(r.status, 403);
        r = await form(
          "/account",
          {
            intent: "profile",
            display_name: "Updated Traveller",
            language: "ur",
            csrf,
          },
          cookies,
        );
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Updated Traveller/);
        let tokens = (
          await publicApi.mobileLogin({
            email,
            password,
            device_name: "Acceptance native",
          })
        ).data;
        const native = createApiClient({
          origin: apiOrigin,
          accessToken: () => tokens.access_token,
        });
        assert.equal(
          (await native.me()).data.display_name,
          "Updated Traveller",
        );
        const direct = await fetch(webOrigin + "/api/v1/me", {
          headers: { Cookie: cookies },
        });
        assert.equal(direct.status, 200);
        // Browser proxy preserves separate Set-Cookie headers too.
        const proxyLogin = await fetch(webOrigin + "/api/v1/auth/login", {
          method: "POST",
          headers: { Origin: webOrigin, "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        assert.equal(proxyLogin.status, 200);
        assert.equal(proxyLogin.headers.getSetCookie().length, 2);
        r = await form(
          "/providers",
          {
            intent: "enroll",
            csrf,
            capability: "tour_guide",
            legal_name: "",
            business_name: "",
            phone: "",
            address: "",
            submit: "no",
          },
          cookies,
        );
        assert.equal(r.status, 200);
        assert.match(await r.text(), /draft/);
        r = await form(
          "/providers",
          {
            intent: "enroll",
            csrf,
            capability: "tour_guide",
            legal_name: "Legal Person",
            business_name: "Acceptance Tours",
            phone: "+92 333 1234567",
            address: "Islamabad address",
            submit: "yes",
          },
          cookies,
        );
        assert.equal(r.status, 200);
        const enrollment = (await native.enrollments()).data[0];
        assert.equal(enrollment.status, "submitted");
        await publicApi.register({
          email: "admin@example.test",
          password,
          display_name: "Administrator",
        });
        await publicApi.verifyEmail(mail("admin@example.test", "verify"));
        op("grant-admin", "admin@example.test");
        const adminTokens = (
          await publicApi.mobileLogin({ email: "admin@example.test", password })
        ).data;
        const admin = createApiClient({
          origin: apiOrigin,
          accessToken: () => adminTokens.access_token,
        });
        assert.equal(
          (await admin.adminEnrollments()).data[0].status,
          "submitted",
        );
        r = await form("/login", {
          intent: "login",
          email: "admin@example.test",
          password,
        });
        assert.equal(r.status, 302);
        const ac = r.headers.getSetCookie();
        const adminCookies = ac.map((c) => c.split(";")[0]).join("; ");
        const adminCsrf = ac
          .find((c) => c.startsWith("findotrip_csrf="))
          .split(";")[0]
          .split("=")[1];
        const inquiryId = randomUUID();
        const inquiryFields = {
          id: inquiryId,
          category: "partnership",
          email: "partner@example.test",
          message: "Acceptance partner inquiry for the staff queue.",
        };
        for (const [path, category] of [
          ["/partners", "partnership"],
          ["/feedback", "feedback"],
          ["/report", "issue"],
        ]) {
          const response = await fetch(webOrigin + path + "?category=contact", {
            redirect: "manual",
          });
          assert.equal(response.status, 301);
          assert.equal(
            response.headers.get("location"),
            "/contact?category=" + category,
          );
          const page = await fetch(webOrigin + path);
          assert.equal(page.status, 200);
          assert(
            (await page.text()).includes(`value="${category}" selected=""`),
          );
        }
        assert.equal((await fetch(webOrigin + "/contact")).status, 200);
        assert.equal((await fetch(webOrigin + "/admin/inquiries")).status, 401);
        assert.equal(
          (
            await fetch(webOrigin + "/admin/inquiries", {
              headers: { Cookie: cookies },
            })
          ).status,
          403,
        );
        assert.equal(
          (await form("/contact", { ...inquiryFields, category: "invalid" }))
            .status,
          422,
        );
        const submitted = await form("/contact", inquiryFields);
        assert.equal(submitted.status, 200);
        assert((await submitted.text()).includes(inquiryId));
        assert.equal((await form("/contact", inquiryFields)).status, 200);
        assert.equal(
          (
            await form("/contact", {
              ...inquiryFields,
              message: "Different content on the same ID.",
            })
          ).status,
          409,
        );
        const inbox = await fetch(webOrigin + "/admin/inquiries", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(inbox.status, 200);
        assert.equal(
          (await inbox.text()).split(">" + inquiryFields.message + "</p>")
            .length - 1,
          1,
        );
        const partnerQueue = "/admin/inquiries?status=new&category=partnership";
        const close = await form(
          partnerQueue,
          { id: inquiryId, csrf: adminCsrf, status: "closed" },
          adminCookies,
        );
        assert.equal(close.status, 303);
        assert.equal(close.headers.get("location"), partnerQueue);
        const closed = await fetch(
          webOrigin + "/admin/inquiries?status=closed&category=partnership",
          { headers: { Cookie: adminCookies } },
        );
        assert((await closed.text()).includes(inquiryFields.message));
        assert.equal(
          (
            await form(
              "/admin/inquiries?status=closed&category=partnership",
              { id: inquiryId, csrf: adminCsrf, status: "new" },
              adminCookies,
            )
          ).status,
          303,
        );
        const replayReopen = await form(
          partnerQueue,
          { id: inquiryId, csrf: adminCsrf, status: "new" },
          adminCookies,
        );
        assert.equal(replayReopen.status, 303);
        const auditFilters = "category=inquiry&subject=" + inquiryId;
        const inquiryAudit = (await admin.adminAudit(auditFilters)).data;
        assert.equal(inquiryAudit.events.length, 2);
        assert.deepEqual(
          inquiryAudit.events.map((event) => event.inquiry_status),
          ["new", "closed"],
        );
        assert(
          inquiryAudit.events.every(
            (event) => event.actor_display_name === "Administrator",
          ),
        );
        assert(
          inquiryAudit.events.every(
            ({ category, subject_id, action }) =>
              category === "inquiry" &&
              subject_id === inquiryId &&
              action === "inquiry_triaged",
          ),
        );
        const inquiryAudits = await fetch(
          webOrigin + "/admin/audit?" + auditFilters,
          {
            headers: { Cookie: adminCookies },
          },
        );
        const inquiryAuditHtml = await inquiryAudits.text();
        assert.equal(inquiryAudits.status, 200);
        assert.match(inquiryAuditHtml, /Inquiry closed/);
        assert.match(inquiryAuditHtml, /Inquiry reopened/);
        assert.match(inquiryAuditHtml, /Actor (?:<!-- -->)?Administrator<\/a>/);
        assert(!inquiryAuditHtml.includes(inquiryFields.message));
        assert(!inquiryAuditHtml.includes(inquiryFields.email));
        const seedFeedback = (from, to) =>
          execFileSync(
            psql,
            [
              "-X",
              "-v",
              "ON_ERROR_STOP=1",
              "-Atc",
              `
              INSERT INTO inquiries(id,category,email,message,created_at)
              SELECT gen_random_uuid(),'feedback','fixture@example.test',
                     'Pagination feedback ' || n,
                     '2026-01-01T00:00:00Z'::timestamptz + n * interval '1 microsecond'
              FROM generate_series(${from},${to}) n
            `,
            ],
            { env: { ...pgEnv, PGDATABASE: name }, encoding: "utf8" },
          );
        const feedbackQueue = "/admin/inquiries?status=new&category=feedback";
        const asAdmin = { headers: { Cookie: adminCookies } };
        seedFeedback(1, 20);
        let feedbackPage = await fetch(webOrigin + feedbackQueue, asAdmin);
        assert.equal(feedbackPage.status, 200);
        assert.match(feedbackPage.headers.get("cache-control"), /no-store/);
        const exactPage = await feedbackPage.text();
        assert.doesNotMatch(exactPage, /Next page|Acceptance partner inquiry/);
        seedFeedback(21, 21);
        feedbackPage = await fetch(
          webOrigin + "/api/v1" + feedbackQueue,
          asAdmin,
        );
        const firstFeedback = await feedbackPage.json();
        assert.equal(firstFeedback.has_more, true);
        assert.equal(firstFeedback.data.length, 20);
        assert.equal(firstFeedback.data[0].message, "Pagination feedback 21");
        assert.equal(firstFeedback.data[19].message, "Pagination feedback 2");
        const secondFeedback = await fetch(
          webOrigin + feedbackQueue + "&page=2",
          asAdmin,
        );
        const pageTwo = await secondFeedback.text();
        assert.match(pageTwo, /Pagination feedback 1<\/p>/);
        assert.match(pageTwo, /Previous page/);
        assert.doesNotMatch(pageTwo, /Next page|Acceptance partner inquiry/);
        const invalidQueue = await fetch(
          webOrigin + "/api/v1/admin/inquiries?category=invalid",
          asAdmin,
        );
        assert.equal(invalidQueue.status, 422);
        const careers = "/careers";
        const jobsAdmin = "/admin/careers";
        assert.equal((await fetch(webOrigin + jobsAdmin)).status, 401);
        assert.equal(
          (await fetch(webOrigin + jobsAdmin, { headers: { Cookie: cookies } }))
            .status,
          403,
        );
        const jobId = randomUUID();
        const jobFields = {
          csrf: adminCsrf,
          id: jobId,
          title: "Acceptance Trip Coordinator",
          location: "Hunza",
          description:
            "Coordinate trip listings and travelers.\nHelp providers prepare itineraries.",
          application_url: "https://example.test/jobs/coordinator",
          expires_on: new Date(Date.now() + 86400000 * 2)
            .toISOString()
            .slice(0, 10),
        };
        const saveJob = (revision, status, fields = {}) =>
          form(
            jobsAdmin,
            { ...jobFields, revision: String(revision), status, ...fields },
            adminCookies,
          );
        assert.equal(
          (
            await form(
              jobsAdmin,
              { ...jobFields, revision: "0", status: "draft" },
              cookies,
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await saveJob(0, "published", {
              application_url: "javascript:alert(1)",
            })
          ).status,
          422,
        );
        assert.equal((await saveJob(0, "draft")).status, 303);
        assert(
          !(await (await fetch(webOrigin + careers)).text()).includes(
            jobFields.title,
          ),
        );
        assert.equal(
          (await saveJob(1, "published", { expires_on: "2000-01-01" })).status,
          422,
        );
        assert.equal((await saveJob(1, "published")).status, 303);
        assert.equal((await saveJob(1, "draft")).status, 409);
        const publishedJob = await (await fetch(webOrigin + careers)).text();
        assert(publishedJob.includes(jobFields.title));
        assert(publishedJob.includes(jobFields.application_url));
        execFileSync(
          psql,
          [
            "-X",
            "-v",
            "ON_ERROR_STOP=1",
            "-c",
            `UPDATE career_jobs SET expires_on='2000-01-01' WHERE id='${jobId}'`,
          ],
          { env: { ...pgEnv, PGDATABASE: name } },
        );
        assert(
          !(await (await fetch(webOrigin + careers)).text()).includes(
            jobFields.title,
          ),
        );
        assert.equal((await saveJob(2, "archived")).status, 303);
        assert.equal((await saveJob(3, "published")).status, 409);

        r = await fetch(webOrigin + "/admin", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        const adminDashboard = await r.text();
        assert.match(adminDashboard, /Acceptance Tours/);
        assert.match(adminDashboard, /aria-label="Administration"/);
        assert.match(adminDashboard, /aria-current="page"[^>]*href="\/admin"/);
        const overview = await fetch(webOrigin + "/admin/overview", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(overview.status, 200);
        assert.match(overview.headers.get("cache-control"), /no-store/);
        const overviewHtml = await overview.text();
        assert.match(overviewHtml, /Marketplace overview/);
        assert.match(overviewHtml, /name="robots" content="noindex"/);
        assert.doesNotMatch(overviewHtml, /rel="canonical"/);
        assert.doesNotMatch(overviewHtml, /Acceptance Tours/);
        for (const query of ["days=1", "days=7&days=28"]) {
          const invalid = await fetch(webOrigin + "/admin/overview?" + query, {
            headers: { Cookie: adminCookies },
          });
          assert.equal(invalid.status, 422);
          assert.match(invalid.headers.get("cache-control"), /no-store/);
          assert.match(await invalid.text(), /Show the last 7 days/);
        }
        const signedOutOverview = await fetch(webOrigin + "/admin/overview");
        assert.equal(signedOutOverview.status, 401);
        assert.match(
          await signedOutOverview.text(),
          /Sign in to view the marketplace overview/,
        );
        for (const path of [
          "/admin",
          "/admin/accounts",
          "/admin/operations",
          "/admin/overview",
        ]) {
          const denied = await fetch(webOrigin + path, {
            headers: { Cookie: cookies },
          });
          assert.equal(denied.status, 403);
          const deniedHtml = await denied.text();
          assert.doesNotMatch(deniedHtml, /aria-label="Administration"/);
          if (path === "/admin/overview") {
            assert.match(
              deniedHtml,
              /href="\/workspace"[^>]*>Open your travel workspace/,
            );
            assert.doesNotMatch(deniedHtml, /Booking activity|Needs attention/);
          }
        }
        const signedOutAdmin = await fetch(webOrigin + "/admin");
        assert.equal(signedOutAdmin.status, 401);
        assert.doesNotMatch(
          await signedOutAdmin.text(),
          /aria-label="Administration"/,
        );
        const adminFinance = await fetch(webOrigin + "/finance", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(adminFinance.status, 200);
        const adminFinancePage = await adminFinance.text();
        assert.match(adminFinancePage, /Platform finance/);
        assert.match(adminFinancePage, /aria-label="Administration"/);
        r = await form(
          "/admin",
          {
            intent: "decision",
            id: enrollment.id,
            decision: "approved",
            reason: "Acceptance review passed",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Decision recorded/);
        assert.deepEqual((await native.me()).data.capabilities, ["tour_guide"]);
        // Phase 4: native upload + web listing form + review/publication + real public gallery.
        const bytes = new Uint8Array(
          readFileSync(new URL("./fixtures/photo.png", import.meta.url)),
        );
        const image = (
          await native.initiateUpload({
            purpose: "listing_image",
            content_type: "image/png",
            size: bytes.length,
          })
        ).data;
        await native.uploadBytes(image.id, bytes);
        await native.completeUpload(image.id);
        r = await fetch(webOrigin + "/manage/new/tour", {
          headers: { Cookie: cookies },
        });
        assert.equal(r.status, 200);
        assert(
          (await r.text()).includes('name="duration_minutes"'),
          "Tour editor renders its fields",
        );
        const acceptedTitle =
          "Acceptance Valley Tour, Hunza; وادی ہنزہ وادی ہنزہ وادی ہنزہ";
        r = await form(
          "/manage/new/tour",
          {
            intent: "save",
            csrf,
            title: acceptedTitle,
            description: "A genuine database-backed acceptance tour fixture.",
            city: "Hunza",
            country: "Pakistan",
            rate: "1250.00",
            amenities: "Guide",
            duration_minutes: "180",
            capacity: "8",
            departure_policy: "shared",
            languages: "English\nUrdu",
            itinerary: "Meet the guide\nExplore the valley",
            inclusions: "Guide",
            exclusions: "Meals",
            requirements: "Comfortable walking shoes",
            meeting_point: "Hunza starting point",
            media_ids: image.id,
          },
          cookies,
        );
        assert.equal(r.status, 302);
        const editRoute = r.headers.get("location");
        assert.match(editRoute, /^\/manage\//);
        const listingId = editRoute.split("/").pop();
        const owned = (await native.ownedListing(listingId)).data;
        assert.equal(owned.tour.duration_minutes, 180);
        assert.equal(owned.rate_minor, "125000");
        await assert.rejects(
          publicApi.listing(listingId),
          (e) => e.status === 404,
        );
        r = await form(
          editRoute,
          { intent: "transition", csrf, revision: "1", action: "submit" },
          cookies,
        );
        assert.equal(r.status, 302);
        r = await fetch(webOrigin + "/listing-review", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Acceptance Valley Tour/);
        r = await form(
          "/listing-review",
          {
            intent: "transition",
            csrf: adminCsrf,
            id: listingId,
            revision: "1",
            action: "approved",
            reason: "Listing details reviewed",
          },
          adminCookies,
        );
        assert.equal(r.status, 302);
        await assert.rejects(
          publicApi.listing(listingId),
          (e) => e.status === 404,
        );
        r = await form(
          editRoute,
          { intent: "transition", csrf, revision: "1", action: "publish" },
          cookies,
        );
        assert.equal(r.status, 302);
        assert.equal(
          (await publicApi.catalog("q=Acceptance&city=Hunza&kind=tour")).data
            .total,
          1,
        );
        r = await fetch(webOrigin + "/listings/" + listingId);
        assert.equal(r.status, 200);
        const listingHtml = await r.text();
        assert.match(listingHtml, /Meeting point/);
        assert.match(listingHtml, /<title>Acceptance Valley Tour/);
        assert.ok(
          listingHtml.includes(
            'rel="canonical" href="' +
              webOrigin +
              "/listings/" +
              listingId +
              '"',
          ),
        );
        assert.match(listingHtml, /property="og:image"/);
        const structured = (html) =>
          JSON.parse(
            html.match(
              /<script type="application\/ld\+json">([^<]+)<\/script>/,
            )?.[1] ?? "null",
          );
        const trail = structured(listingHtml);
        assert.equal(trail["@type"], "BreadcrumbList");
        assert.deepEqual(
          trail.itemListElement.map((step) => [
            step.position,
            step.name,
            step.item,
          ]),
          [
            [1, "All listings", webOrigin + "/catalog"],
            [2, acceptedTitle, webOrigin + "/listings/" + listingId],
          ],
        );
        const publicHome = await fetch(webOrigin + "/?utm_source=example", {
          headers: { "X-Forwarded-Host": "untrusted.example" },
        });
        assert.deepEqual(structured(await publicHome.text()), {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "FindoTrip",
          url: webOrigin + "/",
        });
        assert.doesNotMatch(listingHtml, /name="robots" content="noindex"/);
        const campaign = await fetch(
          webOrigin +
            "/CATALOG/?utm_source=campaign&email=exclude-example&session=ignored",
        );
        assert.equal(campaign.status, 200);
        const baseHtml = await campaign.text();
        assert.ok(
          baseHtml.includes('rel="canonical" href="' + webOrigin + '/catalog"'),
        );
        assert.ok(
          baseHtml.includes(
            'property="og:url" content="' + webOrigin + '/catalog"',
          ),
        );
        assert.doesNotMatch(
          baseHtml,
          /name="robots" content="noindex"|exclude-example|Clear filters/,
        );
        // The first photo must be requested once at high priority. A second
        // preload cannot upgrade a low-priority request already in flight.
        const leadImages =
          baseHtml.match(
            /<link[^>]+rel="preload"[^>]+as="image"[^>]+variant=card[^>]*>/gi,
          ) ?? [];
        assert.equal(leadImages.length, 1);
        assert.match(leadImages[0], /fetchpriority="high"/i);
        const filtered = await fetch(
          webOrigin + "/catalog?city=Hunza&utm_source=hidden",
        );
        const filterHtml = await filtered.text();
        assert.equal(filtered.status, 200);
        assert.match(filterHtml, /name="robots" content="noindex"/);
        assert.ok(
          filterHtml.includes(
            'rel="canonical" href="' + webOrigin + '/catalog"',
          ),
        );
        for (const path of [
          "/listings/nonexistent",
          "/route-that-does-not-exist",
        ]) {
          const response = await fetch(webOrigin + path);
          assert.equal(response.status, 404);
          const html = await response.text();
          assert.match(html, /name="robots" content="noindex"/);
          assert.doesNotMatch(html, /rel="canonical"/);
          assert.match(html, /<title>[^<]+ · FindoTrip<\/title>/);
          assert.equal(structured(html), null);
        }
        const preview = await fetch(
          webOrigin + "/api/v1/media/" + image.id + "?variant=card",
        );
        assert.equal(preview.status, 200);
        assert.equal(preview.headers.get("content-type"), "image/jpeg");
        assert((await preview.arrayBuffer()).byteLength > 0);
        const sitemapIndex = await (
          await fetch(webOrigin + "/sitemap.xml")
        ).text();
        const listingSitemap = webOrigin + "/sitemap-listings.xml?page=1";
        assert(sitemapIndex.includes("<loc>" + listingSitemap + "</loc>"));
        const listingXml = await (await fetch(listingSitemap)).text();
        assert(
          listingXml.includes(
            "<loc>" + webOrigin + "/listings/" + listingId + "</loc>",
          ),
        );

        r = await fetch(
          webOrigin + "/api/v1/media/" + image.id + "?variant=thumbnail",
        );
        assert.equal(r.status, 200);
        assert.equal(r.headers.get("content-type"), "image/jpeg");
        assert((await r.arrayBuffer()).byteLength > 0);
        r = await fetch(webOrigin + "/hosts/" + owned.owner_id);
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Updated Traveller/);
        // Phase 5: actual provider scheduling form, public calendar, native quote and web breakdown.
        const serviceDate = new Date(Date.now() + 2 * 86400000)
          .toISOString()
          .slice(0, 10);
        const departureId = randomUUID();
        const inventoryFields = {
          intent: "configure",
          csrf,
          version: "0",
          timezone: "Asia/Karachi",
          min_stay: "1",
          max_stay: "30",
          buffer_minutes: "0",
          fee: "10",
          tax: "5",
          discount: "0",
          rule_count: "0",
          departure_count: "1",
          block_count: "0",
          departure_0_id: departureId,
          departure_0_start: `${serviceDate}T10:00:00+05:00`,
          departure_0_end: `${serviceDate}T12:00:00+05:00`,
          departure_0_private: "shared",
          departure_0_capacity: "8",
          departure_0_blocked: "0",
          departure_0_rate: "1500",
        };
        r = await fetch(webOrigin + "/inventory/" + listingId, {
          headers: { Cookie: cookies },
        });
        assert.equal(r.status, 200);
        r = await form("/inventory/" + listingId, inventoryFields, cookies);
        assert.equal(r.status, 302);
        const config = (await native.inventoryConfig(listingId)).data;
        assert.equal(config.version, 1);
        const input = {
          resource_id: departureId,
          start: inventoryFields.departure_0_start,
          end: inventoryFields.departure_0_end,
          quantity: 2,
        };
        assert.equal(
          (await publicApi.availability(listingId, input)).data.total_minor,
          "316050",
        );
        for (const invalid of [
          "kind=property&start=2027-02-30&end=2027-03-01&city=NoSuchCity",
          "kind=vehicle&start=2027-01-01&end=2027-01-02",
          "kind=boat",
          "kind=property&kind=tour",
          "page=0",
        ]) {
          const response = await fetch(webOrigin + "/date-search?" + invalid);
          assert.equal(response.status, 422);
          assert.match(
            await response.text(),
            /name="robots" content="noindex"/,
          );
        }
        const resumeResponse = await form("/availability/" + listingId, {
          intent: "sign-in",
          ...input,
          quantity: "2",
          promotion_code: "NOT_IN_URL",
        });
        assert.equal(resumeResponse.status, 303);
        const resumePath = resumeResponse.headers.get("location");
        assert.ok(resumePath.startsWith("/login?listing=" + listingId));
        assert.ok(!resumePath.includes("NOT_IN_URL"));
        const resumeLogin = await form(resumePath, {
          intent: "login",
          email,
          password,
        });
        assert.equal(resumeLogin.status, 302);
        const resumed = new URL(resumeLogin.headers.get("location"), webOrigin);
        assert.equal(resumed.pathname, "/availability/" + listingId);
        assert.equal(resumed.searchParams.get("resource_id"), departureId);
        assert.equal(resumed.searchParams.get("quantity"), "2");
        assert.equal(resumed.searchParams.get("from"), input.start);
        const legacySearch = await form("/date-search?kind=tour", {
          ...input,
          listing_ids: "ignored",
          quantity: "2",
        });
        assert.equal(legacySearch.status, 303);
        const searchPath = legacySearch.headers.get("location");
        assert.ok(!searchPath.includes("ignored"));
        const match = await fetch(webOrigin + searchPath);
        assert.equal(match.status, 200);
        assert.match(
          await match.text(),
          new RegExp(
            "/availability/" + listingId + "\\?resource_id=" + departureId,
          ),
        );
        const cal = await publicApi.calendar(
          listingId,
          new URLSearchParams({
            resource_id: departureId,
            start: serviceDate,
            days: "7",
          }).toString(),
        );
        assert.equal(cal.data[0].state, "available");
        r = await fetch(
          webOrigin +
            "/availability/" +
            listingId +
            "?" +
            new URLSearchParams({
              resource_id: departureId,
              start: serviceDate,
              days: "7",
            }),
        );
        assert.equal(r.status, 200);
        assert((await r.text()).includes("Show calendar"));
        r = await form(
          "/availability/" + listingId,
          { intent: "quote", csrf, ...input, quantity: "2" },
          cookies,
        );
        assert.equal(r.status, 302);
        const quoteRoute = r.headers.get("location");
        assert.match(quoteRoute, /^\/quotes\//);
        r = await fetch(webOrigin + quoteRoute, {
          headers: { Cookie: cookies },
        });
        assert.equal(r.status, 200);
        assert((await r.text()).includes("Your price quote"));
        const issued = (await native.quote(quoteRoute.split("/").pop())).data;
        assert.equal(issued.snapshot.total_minor, "316050");
        const guestEmail = "booking-guest@example.test";
        await publicApi.register({
          email: guestEmail,
          password,
          display_name: "Booking Guest",
        });
        await publicApi.verifyEmail(mail(guestEmail, "verify"));
        const guestLogin = await fetch(webOrigin + "/api/v1/auth/login", {
          method: "POST",
          headers: { Origin: webOrigin, "Content-Type": "application/json" },
          body: JSON.stringify({ email: guestEmail, password }),
        });
        assert.equal(guestLogin.status, 200);
        const guestCookies = guestLogin.headers
          .getSetCookie()
          .map((cookie) => cookie.split(";")[0])
          .join("; ");
        const guestCsrf = (await guestLogin.json()).data.csrf_token;
        const guestTokens = (
          await publicApi.mobileLogin({
            email: guestEmail,
            password,
            device_name: "Guest native",
          })
        ).data;
        const guest = createApiClient({
          origin: apiOrigin,
          accessToken: () => guestTokens.access_token,
        });
        const profile = {
          intent: "profile",
          csrf: guestCsrf,
          display_name: "Booking Guest",
          language: "en",
        };
        const actorId = (await guest.me()).data.id;
        assert.equal((await guest.me()).data.preferences.marketing, false);
        assert.equal(
          (
            await form(
              "/account",
              { ...profile, marketing: "on" },
              guestCookies,
            )
          ).status,
          200,
        );
        assert.equal((await guest.me()).data.preferences.marketing, true);
        assert.equal(
          (await form("/account", profile, guestCookies)).status,
          200,
        );
        assert.equal((await guest.me()).data.preferences.marketing, false);
        assert.equal(
          (await form("/account", profile, guestCookies)).status,
          200,
        );
        assert.equal(
          sql(
            `SELECT string_agg(action, ',' ORDER BY id) FROM identity_audit
               WHERE actor_id='${actorId}' AND subject_id=actor_id
                 AND action IN ('marketing_opted_in','marketing_opted_out')`,
            name,
          ),
          "marketing_opted_in,marketing_opted_out",
        );
        const reviewPage = "/listings/" + listingId + "/reviews";
        r = await fetch(webOrigin + reviewPage);
        assert.equal(r.status, 200);
        assert.match(await r.text(), /No guest reviews yet/);
        r = await form(
          reviewPage,
          { intent: "save", csrf: guestCsrf, listing: listingId },
          guestCookies,
        );
        assert.equal(r.status, 303);
        assert.equal((await guest.workspace()).data.favorites[0].id, listingId);
        const settings = {
          intent: "settings",
          csrf: guestCsrf,
          appearance: "dark",
          review_reminders: "on",
          private_profile: "on",
        };
        r = await form("/workspace", settings, guestCookies);
        assert.equal(r.status, 200);
        assert.equal((await guest.me()).data.preferences.appearance, "dark");
        r = await fetch(webOrigin + "/workspace", {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 200);
        const workspaceHtml = await r.text();
        assert.match(workspaceHtml, /data-theme="dark"/);
        assert.match(workspaceHtml, /Saved favorites/);
        r = await form(
          "/workspace/export",
          { intent: "export", csrf: guestCsrf, password },
          guestCookies,
        );
        assert.equal(r.status, 200);
        assert.match(r.headers.get("content-disposition"), /^attachment/);
        assert.equal((await r.json()).account.email, guestEmail);
        r = await form(
          "/workspace",
          { intent: "deletion", csrf: guestCsrf, password },
          guestCookies,
        );
        assert.equal(r.status, 200);
        assert.equal((await guest.workspace()).data.deletion_requested, true);
        const guestQuote = (await guest.createQuote(listingId, input)).data;
        const checkout = "/checkout/" + guestQuote.id;
        r = await fetch(webOrigin + checkout, {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Hold availability/);
        const holdFields = {
          csrf: guestCsrf,
          key: randomUUID(),
          kind: "tour",
          name: "Booking Guest",
          count: "2",
        };
        const settingsRoute = "/admin/settings";
        const setting = (paused, revision) =>
          form(
            settingsRoute,
            {
              csrf: adminCsrf,
              paused: String(paused),
              revision: String(revision),
              reason: paused
                ? "Acceptance maintenance pause"
                : "Acceptance maintenance complete",
            },
            adminCookies,
          );
        assert.equal((await fetch(webOrigin + settingsRoute)).status, 401);
        await assert.rejects(guest.platformSettings(), (e) => e.status === 403);
        await assert.rejects(
          guest.changePlatformSettings({
            booking_holds_paused: true,
            expected_revision: 1,
            reason: "Unauthorized pause",
          }),
          (e) => e.status === 403,
        );
        const duration = (minutes, revision) =>
          form(
            settingsRoute,
            {
              csrf: adminCsrf,
              duration: String(minutes),
              revision: String(revision),
              reason: "Acceptance hold duration adjustment",
            },
            adminCookies,
          );
        const originalSettings = (await admin.platformSettings()).data;
        assert.equal(originalSettings.booking_hold_minutes, 15);
        assert.equal(
          originalSettings.integrations.email_delivery_configured,
          false,
        );
        assert.equal(
          originalSettings.integrations.media_object_storage_configured,
          false,
        );
        assert.equal(
          typeof originalSettings.integrations.stripe_test_checkout_configured,
          "boolean",
        );
        assert.equal(Object.keys(originalSettings.integrations).length, 4);

        await assert.rejects(
          admin.changePlatformSettings({
            booking_hold_minutes: 31,
            expected_revision: originalSettings.revision,
            reason: "Out of bounds duration",
          }),
          (e) => e.status === 422,
        );
        await assert.rejects(
          guest.changePlatformSettings({
            booking_hold_minutes: 10,
            expected_revision: originalSettings.revision,
            reason: "Unauthorized duration",
          }),
          (e) => e.status === 403,
        );
        assert.equal(
          (await duration(9, originalSettings.revision)).status,
          303,
        );
        assert.equal(
          (await duration(10, originalSettings.revision)).status,
          409,
        );
        const initialSettings = (await admin.platformSettings()).data;
        assert.equal(initialSettings.booking_holds_paused, false);
        assert.equal(
          (await setting(true, initialSettings.revision)).status,
          303,
        );
        assert.equal(
          (await setting(false, initialSettings.revision)).status,
          409,
        );
        r = await form(checkout, holdFields, guestCookies);
        assert.equal(r.status, 503);
        assert.match(
          await r.text(),
          /New booking holds are temporarily paused/,
        );
        assert.equal(
          (await setting(false, initialSettings.revision + 1)).status,
          303,
        );
        r = await form(checkout, holdFields, guestCookies);
        assert.equal(r.status, 302);
        const bookingRoute = r.headers.get("location");
        const calendarExport = bookingRoute + "/calendar.ics";
        assert.equal((await fetch(webOrigin + calendarExport)).status, 401);
        assert.equal(
          (
            await fetch(webOrigin + calendarExport, {
              headers: { Cookie: guestCookies },
            })
          ).status,
          409,
        );
        assert.match(bookingRoute, /^\/bookings\//);
        const bookingId = bookingRoute.split("/").pop();
        const originalExpiry = (await guest.booking(bookingId)).data
          .hold_expires_at;
        const remaining = Date.parse(originalExpiry) - Date.now();
        assert(remaining > 8 * 60_000 && remaining <= 9 * 60_000);

        assert.equal(
          (await setting(true, initialSettings.revision + 2)).status,
          303,
        );
        r = await form(checkout, holdFields, guestCookies);
        assert.equal(r.status, 302);
        assert.equal(r.headers.get("location"), bookingRoute);
        r = await fetch(webOrigin + bookingRoute, {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Hold expires at/);
        r = await form(
          bookingRoute,
          { csrf: guestCsrf, key: randomUUID(), action: "submit" },
          guestCookies,
        );
        assert.equal(r.status, 302);
        assert.equal((await guest.booking(bookingId)).data.status, "requested");
        assert.equal(
          (await setting(false, initialSettings.revision + 3)).status,
          303,
        );
        const finalSettings = (await admin.platformSettings()).data;
        assert.equal(finalSettings.booking_holds_paused, false);
        assert.equal(finalSettings.revision, initialSettings.revision + 4);
        assert.deepEqual(
          finalSettings.history.map((event) => event.action),
          [
            "booking_holds_resumed",
            "booking_holds_paused",
            "booking_holds_resumed",
            "booking_holds_paused",
            "booking_hold_duration_changed",
          ],
        );
        r = await fetch(webOrigin + settingsRoute, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Acceptance maintenance complete/);
        const auditRoute = "/admin/audit";
        const auditQuery = "category=settings&subject=platform_settings";
        assert.equal((await fetch(webOrigin + auditRoute)).status, 401);
        await assert.rejects(
          guest.adminAudit(auditQuery),
          (e) => e.status === 403,
        );
        await assert.rejects(
          admin.adminAudit("before=0"),
          (e) => e.status === 422,
        );
        const audits = (await admin.adminAudit(auditQuery)).data;
        assert.equal(audits.events.length, 5);
        assert.equal(audits.events[0].action, "booking_holds_resumed");
        assert.equal(audits.events[0].category, "settings");
        assert.equal(audits.events[0].detail, undefined);
        const earlier = (
          await admin.adminAudit(auditQuery + "&before=" + audits.events[0].id)
        ).data;
        assert.deepEqual(earlier.events, audits.events.slice(1));
        r = await fetch(webOrigin + auditRoute + "?" + auditQuery, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        const settingsAuditMarkup = await r.text();
        assert.match(settingsAuditMarkup, /booking holds resumed/);
        assert.equal((await duration(15, finalSettings.revision)).status, 303);
        await verifyAuditDownload({
          origin: webOrigin,
          markup: settingsAuditMarkup,
          adminCookies,
          guestCookies,
          events: audits.events,
          latest: (await admin.adminAudit(auditQuery)).data,
        });
        assert.equal(
          (await guest.booking(bookingId)).data.hold_expires_at,
          originalExpiry,
        );

        const pauseControl = (control, paused, revision) =>
          form(
            settingsRoute,
            {
              control,
              paused: String(paused),
              revision: String(revision),
              reason: "Test operational maintenance flag",
              csrf: adminCsrf,
            },
            adminCookies,
          );
        const gateSettings = (await admin.platformSettings()).data;
        assert.equal(gateSettings.registration_paused, false);
        assert.equal(gateSettings.listing_submissions_paused, false);
        await assert.rejects(
          admin.changePlatformSettings({
            registration_paused: true,
            listing_submissions_paused: true,
            expected_revision: gateSettings.revision,
            reason: "Two changes in one revision",
          }),
          (e) => e.status === 422,
        );
        assert.equal(
          (
            await pauseControl(
              "registration_paused",
              true,
              gateSettings.revision,
            )
          ).status,
          303,
        );
        assert.equal(
          (
            await pauseControl(
              "listing_submissions_paused",
              true,
              gateSettings.revision,
            )
          ).status,
          409,
        );
        const blockedSignup = {
          intent: "register",
          email: "maintenance-fixture@example.test",
          password,
          display_name: "Maintenance Fixture",
        };
        r = await form("/register", blockedSignup);
        assert.equal(r.status, 503);
        assert.match(
          await r.text(),
          /New account registration is temporarily paused/,
        );
        assert.equal(
          (await admin.adminAccounts("q=maintenance-fixture")).data.length,
          0,
        );
        assert.equal((await guest.booking(bookingId)).data.id, bookingId);
        assert.equal(
          (
            await pauseControl(
              "registration_paused",
              false,
              gateSettings.revision + 1,
            )
          ).status,
          303,
        );
        const templateDraft = {
          email_template: "verify",
          revision: "1",
          subject: "Confirm your FindoTrip email",
          introduction: "Use the account page to finish setup.",
          reason: "Synthetic template revision",
          csrf: adminCsrf,
        };
        assert.equal(
          (
            await form(
              settingsRoute,
              { ...templateDraft, subject: "Invalid\r\nheader" },
              adminCookies,
            )
          ).status,
          422,
        );
        assert.equal(
          (await form(settingsRoute, templateDraft, adminCookies)).status,
          303,
        );
        assert.equal(
          (
            await form(
              settingsRoute,
              { ...templateDraft, subject: "Stale template" },
              adminCookies,
            )
          ).status,
          409,
        );
        assert.equal((await form("/register", blockedSignup)).status, 200);
        const templatedMail = JSON.parse(op("mailbox", blockedSignup.email))[0];
        assert.equal(templatedMail.subject, templateDraft.subject);
        assert.match(templatedMail.body, /single-use token within 30 minutes/);
        assert.match(
          templatedMail.body,
          /Use the account page to finish setup/,
        );
        await publicApi.verifyEmail(templatedMail.body.split(/\s+/)[3]);
        const templateAudit = (
          await admin.adminAudit(
            "category=settings&subject=account-email%3Averify",
          )
        ).data.events;
        assert.equal(templateAudit[0].action, "account_email_template_updated");
        assert.equal(
          (
            await form(
              settingsRoute,
              {
                ...templateDraft,
                revision: "2",
                subject: "FindoTrip verify",
                introduction: "",
              },
              adminCookies,
            )
          ).status,
          303,
        );

        assert.equal(
          (await admin.adminAccounts("q=maintenance-fixture")).data.length,
          1,
        );

        const preferences = (await admin.platformSettings()).data;
        assert.equal(preferences.inquiry_alerts_paused, false);
        assert.equal(preferences.integrations.inquiry_alerts_configured, false);
        assert.equal(
          (
            await pauseControl(
              "inquiry_alerts_paused",
              true,
              preferences.revision,
            )
          ).status,
          303,
        );
        assert.equal(
          (
            await pauseControl(
              "inquiry_alerts_paused",
              false,
              preferences.revision,
            )
          ).status,
          409,
        );
        const pausedAlerts = (await admin.platformSettings()).data;
        assert.equal(pausedAlerts.inquiry_alerts_paused, true);
        assert.equal(pausedAlerts.history[0].action, "inquiry_alerts_paused");
        assert.equal(
          (
            await pauseControl(
              "inquiry_alerts_paused",
              false,
              pausedAlerts.revision,
            )
          ).status,
          303,
        );
        assert.equal(
          (await admin.platformSettings()).data.history[0].action,
          "inquiry_alerts_resumed",
        );

        const sessionPreference = (await admin.platformSettings()).data;
        assert.equal(sessionPreference.active_session_limit, 20);
        const sessionLimit = (limit, revision) =>
          form(
            settingsRoute,
            {
              session_limit: String(limit),
              revision: String(revision),
              reason: "Synthetic platform session policy",
              csrf: adminCsrf,
            },
            adminCookies,
          );
        await assert.rejects(
          guest.changePlatformSettings({
            active_session_limit: 1,
            expected_revision: sessionPreference.revision,
            reason: "Unauthorized setting",
          }),
          (e) => e.status === 403,
        );
        const sessionCredentials = { email: blockedSignup.email, password };
        const firstMobile = (await publicApi.mobileLogin(sessionCredentials))
          .data;
        const secondMobile = (await publicApi.mobileLogin(sessionCredentials))
          .data;
        const asFirstMobile = createApiClient({
          origin: apiOrigin,
          accessToken: () => firstMobile.access_token,
        });
        const asSecondMobile = createApiClient({
          origin: apiOrigin,
          accessToken: () => secondMobile.access_token,
        });
        assert.equal(
          (await sessionLimit(21, sessionPreference.revision)).status,
          422,
        );
        assert.equal(
          (await sessionLimit(2, sessionPreference.revision)).status,
          303,
        );
        assert.equal(
          (await sessionLimit(1, sessionPreference.revision)).status,
          409,
        );
        assert.equal(
          (await asFirstMobile.me()).data.email,
          sessionCredentials.email,
        );
        r = await form("/login", { intent: "login", ...sessionCredentials });
        assert.equal(r.status, 302);
        const cappedCookies = r.headers
          .getSetCookie()
          .map((cookie) => cookie.split(";")[0])
          .join("; ");
        assert.equal(
          (
            await fetch(webOrigin + "/api/v1/me", {
              headers: { Cookie: cappedCookies },
            })
          ).status,
          200,
        );
        await assert.rejects(asFirstMobile.me(), (e) => e.status === 401);
        await assert.rejects(
          publicApi.mobileRefresh(firstMobile.refresh_token),
          (e) => e.status === 401,
        );
        assert.equal(
          (await asSecondMobile.me()).data.email,
          sessionCredentials.email,
        );
        const enforced = (await admin.platformSettings()).data;
        assert.equal(
          enforced.history[0].action,
          "active_session_limit_changed",
        );
        assert.equal((await sessionLimit(1, enforced.revision)).status, 303);
        const concurrentSignIns = await Promise.all([
          publicApi.mobileLogin(sessionCredentials),
          publicApi.mobileLogin(sessionCredentials),
        ]);
        const concurrentSessions = await Promise.allSettled(
          concurrentSignIns.map(({ data }) =>
            createApiClient({
              origin: apiOrigin,
              accessToken: () => data.access_token,
            }).me(),
          ),
        );
        assert.equal(
          concurrentSessions.filter((result) => result.status === "fulfilled")
            .length,
          1,
        );
        const revokedSignIn = concurrentSessions.find(
          (result) => result.status === "rejected",
        );
        assert.equal(revokedSignIn.reason.status, 401);
        assert.equal(
          (await sessionLimit(20, enforced.revision + 1)).status,
          303,
        );

        const outbox = (statement) =>
          execFileSync(
            psql,
            ["-X", "-v", "ON_ERROR_STOP=1", "-Atc", statement],
            {
              env: { ...pgEnv, PGDATABASE: name },
              encoding: "utf8",
            },
          ).trim();
        const diagnosticPath = "/admin/requests";
        assert.equal((await fetch(webOrigin + diagnosticPath)).status, 401);
        const invalidRequest = await fetch(
          apiOrigin +
            "/api/v1/admin/requests/private-invalid-id?value=private-test-query",
          { headers: { Cookie: adminCookies } },
        );
        assert.equal(invalidRequest.status, 422);
        const failedRequestId = invalidRequest.headers.get("x-request-id");
        assert.ok(failedRequestId);
        await assert.rejects(
          guest.adminRequestDiagnostic(failedRequestId),
          (e) => e.status === 403,
        );
        await assert.rejects(
          admin.adminRequestDiagnostic(randomUUID()),
          (e) => e.status === 404,
        );
        const diagnostic = (await admin.adminRequestDiagnostic(failedRequestId))
          .data;
        assert.equal(diagnostic.request_id, failedRequestId);
        assert.equal(diagnostic.route, "/api/v1/admin/requests/{id}");
        assert.equal(diagnostic.status, 422);
        assert.equal(diagnostic.method, "GET");
        assert(!JSON.stringify(diagnostic).includes("private-"));
        const diagnosticReplicaPort = await port();
        const diagnosticReplicaOrigin = `http://127.0.0.1:${diagnosticReplicaPort}`;
        const syntheticIntegrations = {
          STRIPE_SECRET_KEY: "sk_test_fixture_never_send",
          STRIPE_WEBHOOK_SECRET: "whsec_fixture_never_send",
          RESEND_API_KEY: "fixture_mail_key_never_send",
          MAIL_FROM: "fixture-sender@example.test",
          INQUIRY_NOTIFY_TO: "fixture-recipient@example.test",
        };
        const diagnosticReplica = start(path.join(bins, "api"), [], {
          cwd: backend,
          env: {
            ...env,
            ...syntheticIntegrations,
            PORT: String(diagnosticReplicaPort),
          },
        });
        await wait(
          diagnosticReplicaOrigin + "/api/v1/health/live",
          diagnosticReplica,
        );
        const configuredResponse = await fetch(
          diagnosticReplicaOrigin + "/api/v1/admin/settings",
          { headers: { Cookie: adminCookies } },
        );
        assert.equal(configuredResponse.status, 200);
        const configuredBody = await configuredResponse.text();
        assert.deepEqual(JSON.parse(configuredBody).data.integrations, {
          stripe_test_checkout_configured: true,
          email_delivery_configured: true,
          inquiry_alerts_configured: true,
          media_object_storage_configured: false,
        });
        for (const value of Object.values(syntheticIntegrations)) {
          assert.ok(
            !configuredBody.includes(value),
            "Settings exposed runtime configuration",
          );
        }
        async function sharedDiagnostic(id) {
          for (let attempt = 0; attempt < 40; attempt++) {
            const response = await fetch(
              diagnosticReplicaOrigin + "/api/v1/admin/requests/" + id,
              { headers: { Cookie: adminCookies } },
            );
            if (response.ok) return (await response.json()).data;
            assert.equal(response.status, 404);
            await new Promise((resolve) => setTimeout(resolve, 125));
          }
          assert.fail("Diagnostic did not reach the second API replica");
        }
        const shared = await sharedDiagnostic(failedRequestId);
        assert.deepEqual(
          { ...shared, observed_at: Date.parse(shared.observed_at) },
          { ...diagnostic, observed_at: Date.parse(diagnostic.observed_at) },
        );

        outbox(`
          CREATE SEQUENCE diagnostic_fixture_attempts;
          CREATE FUNCTION delay_diagnostic_fixture() RETURNS trigger LANGUAGE plpgsql AS $$
          BEGIN
            IF NEW.route = '/api/v1/admin/requests/{id}'
                AND nextval('diagnostic_fixture_attempts') = 1 THEN
              PERFORM pg_sleep(0.2);
              RAISE EXCEPTION 'Synthetic first-write failure';
            END IF;
            RETURN NEW;
          END;
          $$;
          CREATE TRIGGER delay_diagnostic_fixture BEFORE INSERT ON failed_requests
          FOR EACH ROW EXECUTE FUNCTION delay_diagnostic_fixture();
        `);
        const delayed = await fetch(
          apiOrigin + "/api/v1/admin/requests/invalid",
          {
            headers: { Cookie: adminCookies },
          },
        );
        assert.equal(delayed.status, 422);
        const delayedId = delayed.headers.get("x-request-id");
        assert.ok(delayedId);
        assert.equal((await sharedDiagnostic(delayedId)).status, 422);
        assert.ok(
          Number(
            outbox("SELECT last_value FROM diagnostic_fixture_attempts"),
          ) >= 2,
        );
        outbox(`
          DROP TRIGGER delay_diagnostic_fixture ON failed_requests;
          DROP FUNCTION delay_diagnostic_fixture();
          DROP SEQUENCE diagnostic_fixture_attempts;
        `);

        r = await fetch(webOrigin + diagnosticPath + "?id=" + failedRequestId, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /HTTP status/);
        const providerBookings = await native.bookings("provider=true");
        assert.equal(providerBookings.data[0].id, bookingId);
        r = await form(
          bookingRoute,
          { csrf, key: randomUUID(), action: "accept" },
          cookies,
        );
        assert.equal(r.status, 302);
        assert.equal((await guest.booking(bookingId)).data.status, "confirmed");
        r = await fetch(webOrigin + bookingRoute + "/voucher", {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Confirmation reference/);
        const unrelatedLogin = await form("/login", {
          intent: "login",
          ...sessionCredentials,
        });
        assert.equal(unrelatedLogin.status, 302);
        const unrelatedCookies = unrelatedLogin.headers
          .getSetCookie()
          .map((cookie) => cookie.split(";")[0])
          .join("; ");
        assert.ok(unrelatedCookies);
        const unrelatedCsrf = unrelatedCookies.match(
          /(?:^|; )findotrip_csrf=([^;]+)/,
        )?.[1];
        assert.ok(unrelatedCsrf);
        for (const route of [bookingRoute, bookingRoute + "/payment"]) {
          for (const origin of [webOrigin, apiOrigin + "/api/v1"]) {
            const response = await fetch(origin + route, {
              headers: { Cookie: unrelatedCookies },
            });
            assert.equal(response.status, 404, origin + route);
            assert.ok(!(await response.text()).includes("Booking Guest"));
          }
        }
        const cancel = { key: randomUUID(), action: "cancel" };
        for (const [session, token, expectedStatus] of [
          [unrelatedCookies, unrelatedCsrf, 404],
          [guestCookies, unrelatedCsrf, 403],
        ]) {
          const response = await form(
            bookingRoute,
            { ...cancel, csrf: token },
            session,
          );
          assert.equal(response.status, expectedStatus);
        }
        assert.equal((await guest.booking(bookingId)).data.status, "confirmed");
        const deniedCalendar = await fetch(webOrigin + calendarExport, {
          headers: { Cookie: unrelatedCookies },
        });
        assert.equal(deniedCalendar.status, 404);
        assert.equal(deniedCalendar.headers.get("content-disposition"), null);
        assert.equal(
          deniedCalendar.headers.get("cache-control"),
          "private, no-store",
        );
        const ics = await fetch(webOrigin + calendarExport, {
          headers: { Cookie: guestCookies },
        });
        assert.equal(ics.status, 200);
        assert.match(ics.headers.get("content-type"), /^text\/calendar/);
        assert.match(ics.headers.get("content-disposition"), /attachment/);
        assert.match(ics.headers.get("cache-control"), /no-store/);
        const calendar = await ics.text();
        const providerCalendar = await fetch(webOrigin + calendarExport, {
          headers: { Cookie: cookies },
        });
        assert.equal(providerCalendar.status, 200);
        assert.equal(await providerCalendar.text(), calendar);

        for (const [origin, routes] of [
          [
            webOrigin,
            [
              bookingRoute,
              bookingRoute + ".data",
              bookingRoute + "/payment",
              bookingRoute + "/payment.data",
              bookingRoute + "/voucher",
              bookingRoute + "/voucher.data",
              calendarExport,
            ],
          ],
          [apiOrigin + "/api/v1", [bookingRoute, bookingRoute + "/payment"]],
        ]) {
          for (const route of routes) {
            const url = origin + route;
            const ownerResponse = await fetch(url, {
              headers: { Cookie: guestCookies },
            });
            assert.equal(ownerResponse.status, 200, url);
            assert.match(
              ownerResponse.headers.get("cache-control") ?? "",
              /no-store/,
              url,
            );
            await ownerResponse.arrayBuffer();

            const anonymousResponse = await fetch(url, { redirect: "manual" });
            assert.equal(anonymousResponse.status, 401, url);
            assert.match(
              anonymousResponse.headers.get("cache-control") ?? "",
              /no-store/,
              url,
            );
            assert.equal(
              anonymousResponse.headers.get("content-disposition"),
              null,
              url,
            );
            const body = await anonymousResponse.text();
            assert.doesNotMatch(
              body,
              /Booking Guest|Acceptance Valley Tour|Confirmation reference|BEGIN:VCALENDAR/,
              url,
            );
          }
        }

        const utcCalendarTime = (instant) =>
          new Date(instant).toISOString().replace(/[-:]|\.\d{3}/g, "");
        assert.ok(
          calendar.includes("DTSTART:" + utcCalendarTime(input.start) + "\r\n"),
        );
        assert.ok(
          calendar.includes("DTEND:" + utcCalendarTime(input.end) + "\r\n"),
        );
        assert.ok(calendar.includes("UID:" + bookingId + "@findotrip\r\n"));
        assert.ok(calendar.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n"));
        assert(
          calendar.split("\r\n").every((line) => Buffer.byteLength(line) <= 75),
        );
        assert(
          calendar
            .replaceAll("\r\n ", "")
            .includes("SUMMARY:Acceptance Valley Tour\\, Hunza\\; وادی ہنزہ"),
        );
        assert(!calendar.includes("Booking Guest"));
        const serviceFrom = `${serviceDate}T00:00:00+05:00`;
        const serviceTo = new Date(
          Date.parse(serviceFrom) + 86400000,
        ).toISOString();
        const utilization = (await admin.adminReport(serviceFrom, serviceTo))
          .data.utilization;
        assert.equal(utilization.shared_seats_capacity, 8);
        assert.equal(utilization.shared_seats_booked, 2);
        const confirmed = await guest.bookings("status=confirmed");
        assert.equal(confirmed.data[0].id, bookingId);
        assert.equal((await guest.bookings("status=completed")).data.length, 0);
        r = await form(
          "/chat",
          { intent: "open", booking: bookingId, csrf: guestCsrf },
          guestCookies,
        );
        assert.equal(r.status, 303);
        const chatRoute = r.headers.get("location");
        assert.match(chatRoute, /^\/chat\//);
        const chatId = chatRoute.split("/").pop();
        assert.equal(
          (await native.openConversation(bookingId)).data.message,
          chatId,
        );
        r = await form(
          chatRoute,
          {
            intent: "send",
            body: "Where should we meet for the tour?",
            key: randomUUID(),
            csrf: guestCsrf,
          },
          guestCookies,
        );
        assert.equal(r.status, 303);
        r = await fetch(webOrigin + chatRoute, {
          headers: { Cookie: cookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Where should we meet for the tour/);
        r = await fetch(webOrigin + `/api/v1/conversations/${chatId}/events`, {
          headers: { Cookie: cookies },
          signal: AbortSignal.timeout(5000),
        });
        assert.equal(r.status, 200);
        const live = r.body.getReader();
        try {
          assert.match(
            new TextDecoder().decode((await live.read()).value),
            /event: changed/,
          );
        } finally {
          await live.cancel();
        }
        await assert.rejects(admin.messages(chatId), (e) => e.status === 404);
        const replicaPort = await port();
        const replica = start(path.join(bins, "api"), [], {
          cwd: backend,
          env: { ...env, PORT: String(replicaPort) },
        });
        const replicaOrigin = `http://127.0.0.1:${replicaPort}`;
        await wait(replicaOrigin + "/api/v1/health/live", replica);
        const replicaStream = await fetch(
          replicaOrigin + `/api/v1/conversations/${chatId}/events`,
          {
            headers: { Authorization: `Bearer ${tokens.access_token}` },
            signal: AbortSignal.timeout(8000),
          },
        );
        assert.equal(replicaStream.status, 200);
        const replicaReader = replicaStream.body.getReader();
        const loadStreams =
          mode === "production" && process.env.FINDOTRIP_CHAT_LOAD === "1";
        const loadAbort = new AbortController();
        const loadSignal = AbortSignal.any([
          loadAbort.signal,
          AbortSignal.timeout(12_000),
        ]);
        const streamPath = `/api/v1/conversations/${chatId}/events`;
        const subscribe = (index) =>
          listenForChanges(
            (index % 2 === 0 ? apiOrigin : replicaOrigin) + streamPath,
            index % 4 < 2 ? guestCookies : cookies,
            loadSignal,
          );
        try {
          assert.match(
            new TextDecoder().decode((await replicaReader.read()).value),
            /event: changed/,
          );
          const draft = {
            action: "send",
            client_message_id: randomUUID(),
            body: "A replayed offline message",
          };
          const listeners = loadStreams
            ? await Promise.all(
                Array.from({ length: 24 }, (_, index) => subscribe(index)),
              )
            : [];
          if (loadStreams) {
            await Promise.all(
              [apiOrigin, replicaOrigin].map(async (server) => {
                const denied = await fetch(server + streamPath, {
                  headers: { Cookie: adminCookies },
                  signal: loadSignal,
                });
                assert.equal(denied.status, 404);
                await denied.body?.cancel();
              }),
            );
          }
          const sentAt = performance.now();
          const first = await guest.chatCommand(chatId, draft);
          if (loadStreams) {
            const delays = await Promise.all(
              listeners.map(async ({ initial, next }) => {
                assert.notEqual(await next(), initial);
                return performance.now() - sentAt;
              }),
            );
            checkChatBudget(delays, 1);
          }
          const replay = await guest.chatCommand(chatId, draft);
          assert.equal(first.data.id, replay.data.id);
          assert.match(
            new TextDecoder().decode((await replicaReader.read()).value),
            /event: changed/,
          );
          assert.equal(
            (await native.messages(chatId)).data.filter(
              (m) => m.body === draft.body,
            ).length,
            1,
          );
        } finally {
          loadAbort.abort();
          await replicaReader.cancel();
        }
        const reportTarget = (await native.messages(chatId)).data.find(
          (m) => m.body === "Where should we meet for the tour?",
        );
        assert(reportTarget);
        r = await form(
          chatRoute,
          {
            intent: "report_message",
            message: reportTarget.id,
            reason: "Synthetic moderation acceptance",
            csrf,
          },
          cookies,
        );
        assert.equal(r.status, 200);
        await native.chatCommand(chatId, {
          action: "report_message",
          id: reportTarget.id,
          reason: "Duplicate submission",
        });
        await assert.rejects(
          guest.chatCommand(chatId, {
            action: "report_message",
            id: reportTarget.id,
            reason: "Own message",
          }),
          (e) => e.status === 404,
        );
        await native.chatCommand(chatId, {
          action: "block_messaging",
          blocked: true,
        });
        assert.equal((await native.messages(chatId)).messaging_blocked, true);
        assert.equal((await guest.messages(chatId)).messaging_blocked, false);
        const pausedDraft = {
          action: "send",
          client_message_id: randomUUID(),
          body: "Paused conversation acceptance",
        };
        await assert.rejects(
          guest.chatCommand(chatId, pausedDraft),
          (e) => e.status === 409,
        );
        await assert.rejects(
          native.chatCommand(chatId, pausedDraft),
          (e) => e.status === 409,
        );
        const editedReportTarget = {
          action: "edit",
          id: reportTarget.id,
          body: "Updated meeting question",
        };
        await assert.rejects(
          guest.chatCommand(chatId, editedReportTarget),
          (e) => e.status === 409,
        );
        await native.chatCommand(chatId, {
          action: "block_messaging",
          blocked: false,
        });
        await guest.chatCommand(chatId, pausedDraft);
        await guest.chatCommand(chatId, editedReportTarget);

        const reportsApi = webOrigin + "/api/v1/admin/chat-reports";
        r = await fetch(reportsApi, { headers: { Cookie: guestCookies } });
        assert.equal(r.status, 403);
        r = await fetch(reportsApi, { headers: { Cookie: adminCookies } });
        assert.equal(r.status, 200);
        const { data: abuseReports } = await r.json();
        assert.equal(abuseReports.length, 1);
        assert.match(abuseReports[0].reported_body, /Where should we meet/);
        r = await fetch(webOrigin + "/admin/chat-reports", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Synthetic moderation acceptance/);
        for (const decision of ["escalated", "substantiated", "dismissed"]) {
          r = await form(
            "/admin/chat-reports",
            {
              report: abuseReports[0].id,
              decision,
              reason: "Synthetic review reason",
              csrf: adminCsrf,
            },
            adminCookies,
          );
          assert.equal(r.status, decision === "dismissed" ? 409 : 200);
        }
        r = await fetch(reportsApi + "?state=substantiated", {
          headers: { Cookie: adminCookies },
        });
        const reviewedReport = (await r.json()).data[0];
        assert.equal(reviewedReport.id, abuseReports[0].id);
        assert.equal(reviewedReport.review_reason, "Synthetic review reason");
        const reportAudit = (
          await admin.adminAudit(
            `category=moderation&subject=chat-report%3A${reviewedReport.id}`,
          )
        ).data.events;
        assert.deepEqual(
          reportAudit.map((event) => event.action),
          ["chat_report_substantiated", "chat_report_escalated"],
        );
        assert(reportAudit.every((event) => event.actor_id));
        const auditExportPath = `/admin/audit/export?category=moderation&subject=chat-report%3A${reviewedReport.id}`;
        const anonymousAudit = await fetch(webOrigin + auditExportPath);
        assert.equal(anonymousAudit.status, 401);
        assert.equal(anonymousAudit.headers.get("content-disposition"), null);
        r = await fetch(webOrigin + auditExportPath, {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 403);
        assert.equal(r.headers.get("content-disposition"), null);
        r = await fetch(webOrigin + auditExportPath, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(r.headers.get("content-type"), /^text\/csv/);
        const auditCsv = await r.text();
        assert.match(auditCsv, /chat_report_substantiated/);
        assert.match(auditCsv, /chat_report_escalated/);
        assert.equal(auditCsv.trim().split("\r\n").length, 3);
        assert.doesNotMatch(
          auditCsv,
          /Synthetic review reason|Where should we meet/,
        );

        await guest.chatCommand(chatId, {
          ...editedReportTarget,
          body: "Changed after moderator review",
        });
        const removeMessage = (revision) =>
          form(
            "/admin/chat-reports?state=substantiated",
            {
              intent: "remove_message",
              report: reviewedReport.id,
              revision,
              reason: "Remove confirmed test content",
              csrf: adminCsrf,
            },
            adminCookies,
          );
        assert.equal(
          (await removeMessage(reviewedReport.message_revision)).status,
          409,
        );
        r = await fetch(reportsApi + "?state=substantiated", {
          headers: { Cookie: adminCookies },
        });
        const currentReport = (await r.json()).data[0];
        assert.equal(
          currentReport.current_body,
          "Changed after moderator review",
        );
        assert.notEqual(
          currentReport.message_revision,
          reviewedReport.message_revision,
        );
        assert.equal(
          (await removeMessage(currentReport.message_revision)).status,
          200,
        );
        assert.equal(
          (await removeMessage(currentReport.message_revision)).status,
          409,
        );
        assert.equal(
          (await guest.messages(chatId)).data.find(
            (item) => item.id === reportTarget.id,
          ).body,
          null,
        );
        const removalAudit = (
          await admin.adminAudit(
            `category=moderation&subject=chat-report%3A${reviewedReport.id}`,
          )
        ).data.events;
        assert.equal(
          removalAudit.filter(
            (event) => event.action === "chat_report_message_removed",
          ).length,
          1,
        );

        r = await fetch(webOrigin + "/support");
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Start a visitor conversation/);
        const visitorStart = await fetch(
          webOrigin + "/api/v1/visitor-support",
          { method: "POST", headers: { Origin: webOrigin } },
        );
        assert.equal(visitorStart.status, 200);
        const visitorCookie = visitorStart.headers
          .getSetCookie()[0]
          .split(";")[0];
        const visitor = (await visitorStart.json()).data;
        const visitorSend = await fetch(
          webOrigin + "/api/v1/visitor-support/messages",
          {
            method: "POST",
            headers: {
              Origin: webOrigin,
              Cookie: visitorCookie,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ body: "A question for visitor support" }),
          },
        );
        assert.equal(visitorSend.status, 200);
        r = await fetch(webOrigin + "/staff/support/" + visitor.id, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /A question for visitor support/);
        r = await form(
          "/staff/support/" + visitor.id,
          { csrf: adminCsrf, body: "Here is a staff reply" },
          adminCookies,
        );
        assert.equal(r.status, 303);
        r = await fetch(webOrigin + "/api/v1/visitor-support", {
          headers: { Cookie: visitorCookie },
        });
        assert.equal(
          (await r.json()).data.messages.at(-1).body,
          "Here is a staff reply",
        );
        r = await form(
          "/tickets",
          {
            intent: "create",
            subject: "Question about my tour",
            category: "booking",
            booking: bookingId,
            body: "Can you confirm this itinerary?",
            csrf: guestCsrf,
          },
          guestCookies,
        );
        assert.equal(r.status, 303);
        const ticketRoute = r.headers.get("location");
        const staffRoute = "/staff" + ticketRoute;
        const ticketId = ticketRoute.split("/").pop();
        assert.equal(
          (await guest.ticket(ticketId)).data.ticket.booking_id,
          bookingId,
        );
        assert.equal(
          (await admin.staffTicket(ticketId)).data.detail.ticket.id,
          ticketId,
        );

        r = await fetch(
          webOrigin +
            "/staff/tickets?state=open&category=booking&priority=normal&assignment=unassigned",
          {
            headers: { Cookie: adminCookies },
          },
        );
        assert.equal(r.status, 200);
        const queueHtml = await r.text();
        assert(queueHtml.includes("Question about my tour"));
        assert(queueHtml.includes('name="assignment"'));
        assert(queueHtml.includes('value="unassigned" selected=""'));
        r = await fetch(
          webOrigin + "/staff/tickets?priority=urgent&category=booking",
          {
            headers: { Cookie: adminCookies },
          },
        );
        assert.equal(r.status, 200);
        assert((await r.text()).includes("No matching tickets."));
        r = await fetch(webOrigin + "/tickets?assignment=mine", {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 422);

        const savedTemplates = await admin.saveSupportTemplate({
          name: "Itinerary acknowledgment",
          body: "Thanks for sending your itinerary question.",
          active: true,
        });
        const template = savedTemplates.data[0];
        r = await form(
          staffRoute,
          {
            intent: "template_reply",
            template: template.id,
            template_body: template.body,
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        r = await form(
          staffRoute,
          {
            intent: "request_document",
            body: "Please send the itinerary PDF.",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        const doc = (await guest.ticket(ticketId)).data.documents[0];
        assert.equal(doc.state, "requested");
        const pdf = Buffer.from("%PDF-1.7\nSynthetic itinerary\n%%EOF");
        const file = await guest.initiateUpload({
          purpose: "ticket_document",
          content_type: "application/pdf",
          size: pdf.length,
        });
        await guest.uploadBytes(file.data.id, pdf);
        await guest.completeUpload(file.data.id);
        r = await form(
          ticketRoute,
          {
            intent: "submit_document",
            request: doc.id,
            file: file.data.id,
            csrf: guestCsrf,
          },
          guestCookies,
        );
        assert.equal(r.status, 303);
        r = await form(
          staffRoute,
          {
            intent: "review_document",
            request: doc.id,
            decision: "accept",
            body: "The itinerary was verified.",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        assert.equal(
          (await guest.ticket(ticketId)).data.documents[0].state,
          "accepted",
        );
        const approval = await native.openTicket({
          category: "listing",
          subject: "Question about listing approval",
          body: "Could you confirm the listing review status?",
          listing_id: listingId,
        });
        assert.equal(approval.data.approval.status, "approved");
        await assert.rejects(
          guest.openTicket({
            category: "listing",
            subject: "Question about listing approval",
            body: "Could you confirm the listing review status?",
            listing_id: listingId,
          }),
          (e) => e.status === 404,
        );
        r = await form(
          staffRoute,
          {
            intent: "note",
            body: "Staff-only verification detail",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        r = await fetch(webOrigin + staffRoute, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Staff-only verification detail/);
        r = await fetch(webOrigin + ticketRoute, {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 200);
        assert.doesNotMatch(await r.text(), /Staff-only verification detail/);
        assert.equal(
          (
            await fetch(webOrigin + ticketRoute, {
              headers: { Cookie: cookies },
            })
          ).status,
          404,
        );
        r = await form(
          staffRoute,
          {
            intent: "resolve",
            body: "The itinerary is confirmed",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        r = await fetch(webOrigin + ticketRoute, {
          headers: { Cookie: guestCookies },
        });
        assert.match(await r.text(), /The itinerary is confirmed/);
        r = await form(
          ticketRoute,
          { intent: "rate", score: "5", csrf: guestCsrf },
          guestCookies,
        );
        assert.equal(r.status, 303);
        const managedEmail = "managed-staff-fixture@example.test";
        await publicApi.register({
          email: managedEmail,
          password,
          display_name: "Managed Acceptance Account",
        });
        const managedToken = (
          await publicApi.mobileLogin({ email: managedEmail, password })
        ).data.access_token;
        const managed = createApiClient({
          origin: apiOrigin,
          accessToken: () => managedToken,
        });
        const managedId = (await managed.me()).data.id;
        const accountRoute = "/admin/accounts/" + managedId;
        const accountList = await admin.adminAccounts(
          "q=managed-staff-fixture&verified=false",
        );
        assert.equal(accountList.data[0].id, managedId);
        await assert.rejects(managed.adminAccounts(), (e) => e.status === 403);
        r = await fetch(webOrigin + accountRoute, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Managed Acceptance Account/);
        r = await form(
          accountRoute,
          {
            action: "verify",
            reason: "Fixture ownership evidence checked",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        assert.equal(
          (await admin.adminAccount(managedId)).data.account.email_verified,
          true,
        );
        r = await form(
          accountRoute,
          {
            action: "suspend",
            reason: "Test account suspension",
            duration_hours: "24",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        await assert.rejects(managed.me(), (e) => e.status === 401);
        assert(
          (await admin.adminAccount(managedId)).data.account.suspended_until,
        );
        r = await fetch(webOrigin + accountRoute, {
          headers: { Cookie: adminCookies },
        });
        assert.match(await r.text(), /Suspended until/);

        r = await form(
          accountRoute,
          {
            action: "reinstate",
            reason: "Test account reinstatement",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        await assert.rejects(managed.me(), (e) => e.status === 401);
        assert.equal(
          (await admin.adminAccount(managedId)).data.audit[0].action,
          "admin_reinstated",
        );
        for (const action of ["ban", "lift_ban"]) {
          r = await form(
            accountRoute,
            {
              action,
              password,
              reason: "Synthetic account moderation",
              csrf: adminCsrf,
            },
            adminCookies,
          );
          assert.equal(r.status, 303);
          const moderation = (await admin.adminAccount(managedId)).data;
          assert.equal(
            moderation.account.status,
            action === "ban" ? "banned" : "active",
          );
          assert.equal(
            moderation.audit[0].action,
            action === "ban" ? "admin_banned" : "admin_ban_lifted",
          );
        }

        r = await form(
          accountRoute,
          {
            action: "ban",
            password,
            reason: "Appeal workflow fixture",
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        const appealPath = "/account-appeal";
        const appealInput = {
          intent: "submit",
          email: managedEmail,
          password,
          statement: "Please review this restriction.",
        };
        r = await form(appealPath, { ...appealInput, password: "incorrect" });
        assert.equal(r.status, 401);
        r = await form(appealPath, appealInput);
        assert.equal(r.status, 200);
        assert.equal(r.headers.getSetCookie().length, 0);
        assert.match(await r.text(), /awaiting review/);
        r = await form(appealPath, {
          ...appealInput,
          statement: "Do not overwrite the original.",
        });
        assert.equal(r.status, 200);
        const pendingAppeal = (await admin.adminAccount(managedId)).data.appeal;
        assert.equal(pendingAppeal.statement, appealInput.statement);
        assert.equal(pendingAppeal.reviewable, true);
        assert(
          (await admin.adminAccounts("appeal_pending=true")).data.some(
            (item) => item.id === managedId,
          ),
        );
        r = await form(
          accountRoute,
          {
            action: "review_appeal",
            appeal: pendingAppeal.id,
            decision: "approve",
            reason: "Appeal accepted after checking the evidence.",
            password,
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        const appealAccount = (await admin.adminAccount(managedId)).data;
        assert.equal(appealAccount.account.status, "active");
        assert.equal(appealAccount.appeal.decision, "approved");
        assert.equal(appealAccount.audit[0].action, "appeal_approved");
        await assert.rejects(managed.me(), (e) => e.status === 401);
        r = await form(appealPath, {
          intent: "check",
          email: managedEmail,
          password,
        });
        assert.equal(r.status, 200);
        const appealOutcome = await r.text();
        assert.match(appealOutcome, /Your appeal was approved/);
        assert.match(appealOutcome, /checking the evidence/);

        r = await fetch(
          webOrigin + "/admin/bookings?kind=tour&status=confirmed",
          { headers: { Cookie: adminCookies } },
        );
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Administrator booking queue/);
        assert(
          (await admin.adminBookings("kind=tour&status=confirmed")).data.some(
            (item) => item.id === bookingId,
          ),
        );
        await assert.rejects(guest.adminBookings(), (e) => e.status === 403);
        await assert.rejects(guest.adminOverview(), (e) => e.status === 403);
        const activity = (await admin.adminOverview(28)).data;
        assert.equal(activity.days.length, 28);
        assert(
          activity.recent.some(
            (b) => b.id === bookingId && b.status === "confirmed",
          ),
        );
        assert(
          (await guest.workspace()).data.trips.some((b) => b.id === bookingId),
        );
        const calendarRoute =
          "/admin/bookings/calendar?kind=tour&status=confirmed&week=" +
          new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" }).format(
            new Date(input.start),
          );
        r = await fetch(webOrigin + calendarRoute, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        const calendarBody = await r.text();
        assert.match(calendarBody, /Administrator booking calendar/);
        assert.match(calendarBody, /Next week/);
        assert(calendarBody.includes(`/bookings/${bookingId}`));
        assert.equal((await fetch(webOrigin + calendarRoute)).status, 401);
        const announcementPath = "/announcements";
        r = await form(
          announcementPath,
          { intent: "preference", opted_in: "on", csrf: guestCsrf },
          guestCookies,
        );
        assert.equal(r.status, 303);
        assert.equal((await guest.announcements()).data.opted_in, true);
        await native.announcementPreference(true);
        const when = new Date(Date.now() + 5 * 60 * 60 * 1000 + 5 * 60 * 1000)
          .toISOString()
          .slice(0, 16);
        r = await form(
          "/staff/broadcasts",
          {
            intent: "schedule",
            key: randomUUID(),
            audience: "travelers",
            subject: "Synthetic traveler announcement",
            body: "This announcement exists only in the acceptance database.",
            scheduled_at: when,
            csrf: adminCsrf,
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        const broadcast = (await admin.staffBroadcasts()).data[0];
        assert.equal(broadcast.status, "scheduled");
        assert.match(broadcast.id, /^[a-f0-9-]{36}$/);
        assert.equal((await guest.announcements()).data.unread, 0);
        const scheduledOperations = (await admin.adminOperations()).data;
        assert.equal(scheduledOperations.announcements_due, 0);
        assert.equal(scheduledOperations.announcements_scheduled, 1);
        assert.equal(
          Date.parse(scheduledOperations.next_announcement_at),
          Date.parse(broadcast.scheduled_at),
        );
        const scheduledPage = await fetch(webOrigin + "/admin/operations", {
          headers: { Cookie: adminCookies },
        });
        const scheduledHtml = await scheduledPage.text();
        assert.match(scheduledHtml, /Next scheduled delivery/);
        assert(
          scheduledHtml.includes(scheduledOperations.next_announcement_at),
        );
        execFileSync(
          psql,
          [
            "-X",
            "-v",
            "ON_ERROR_STOP=1",
            "-Atc",
            `UPDATE support_broadcasts SET scheduled_at=clock_timestamp()-interval '1 second' WHERE id='${broadcast.id}'`,
          ],
          { env: { ...pgEnv, PGDATABASE: name }, encoding: "utf8" },
        );
        const operationsPath = "/admin/operations";
        assert.equal((await fetch(webOrigin + operationsPath)).status, 401);
        await assert.rejects(guest.adminOperations(), (e) => e.status === 403);
        outbox(`
          UPDATE booking_outbox SET next_attempt_at='2000-01-01T00:00:00Z'
          WHERE delivered_at IS NULL;
          UPDATE booking_outbox SET attempts=2,next_attempt_at=clock_timestamp()+interval '1 hour'
          WHERE event_id=(SELECT min(event_id) FROM booking_outbox WHERE delivered_at IS NULL);
        `);
        outbox(`
          INSERT INTO mail_outbox(id,status,finished_at,expires_at)
          VALUES ('accepted-fixture','accepted',clock_timestamp(),clock_timestamp()),
                 ('rejected-fixture','failed',clock_timestamp(),clock_timestamp()),
                 ('expired-fixture','expired',clock_timestamp(),clock_timestamp()),
                 ('old-failure-fixture','failed',clock_timestamp()-interval '2 days',clock_timestamp());
          INSERT INTO mail_outbox(id,sender,recipient,subject,body,expires_at,next_attempt_at,attempts)
          VALUES ('pending-fixture','fixture@example.test','fixture@example.test',
                  'Fixture mail','Private fixture body',clock_timestamp()+interval '1 hour',
                  clock_timestamp()+interval '15 minutes',2);
        `);
        const automationRoute = "/admin/support-automation";
        const automationApi = webOrigin + "/api/v1/admin/support-automation";
        assert.equal(
          (await fetch(automationApi, { headers: { Cookie: guestCookies } }))
            .status,
          403,
        );
        const policyDraft = {
          action: "publish_policy",
          opens_at: "09:00",
          closes_at: "17:00",
          first_response_minutes: "60",
          reason: "Synthetic support policy",
          csrf: adminCsrf,
        };
        assert.equal(
          (
            await form(
              automationRoute,
              { ...policyDraft, closes_at: "09:30" },
              adminCookies,
            )
          ).status,
          422,
        );
        assert.equal(
          (await form(automationRoute, policyDraft, adminCookies)).status,
          200,
        );
        const escalatedDraft = await form(
          "/tickets",
          {
            intent: "create",
            subject: "Synthetic overdue reply",
            category: "account",
            body: "A ticket to test the support escalation preview.",
            csrf: guestCsrf,
          },
          guestCookies,
        );
        assert.equal(escalatedDraft.status, 303);
        const escalationTicketId = escalatedDraft.headers
          .get("location")
          .split("/")
          .pop();
        outbox(`UPDATE support_tickets SET first_response_due_at=clock_timestamp()-interval '1 hour'
          WHERE id='${escalationTicketId}';`);
        const automationRule = {
          action: "publish_rule",
          enabled: "true",
          grace_minutes: "0",
          reason: "Synthetic escalation rule",
          csrf: adminCsrf,
        };
        assert.equal(
          (await form(automationRoute, automationRule, adminCookies)).status,
          200,
        );
        const scheduledRule = {
          ...automationRule,
          enabled: "false",
          effective_at: "2099-01-01T10:00",
        };
        assert.equal(
          (await form(automationRoute, scheduledRule, adminCookies)).status,
          200,
        );
        assert.equal(
          (await form(automationRoute, scheduledRule, adminCookies)).status,
          409,
        );
        r = await fetch(automationApi, { headers: { Cookie: adminCookies } });
        assert.equal(r.status, 200);
        const automation = (await r.json()).data;
        assert.equal(automation.policies[0].active, true);
        assert.equal(automation.rules.filter((rule) => rule.active).length, 1);
        assert.equal(automation.rules[0].enabled, true);
        assert.equal(automation.candidates[0].ticket_id, escalationTicketId);
        assert.equal(
          (await guest.ticket(escalationTicketId)).data.ticket.priority,
          "normal",
        );
        r = await fetch(webOrigin + automationRoute, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Preview active escalation rule/);
        const policyAudit = (
          await admin.adminAudit("category=settings&subject=support-sla")
        ).data.events;
        assert.equal(policyAudit[0].action, "support_sla_policy_published");

        outbox(`UPDATE failed_requests SET observed_at=now()-interval '25 hours'
          WHERE request_id='${failedRequestId}';`);
        assert.equal(
          (
            await fetch(
              diagnosticReplicaOrigin +
                "/api/v1/admin/requests/" +
                failedRequestId,
              {
                headers: { Cookie: adminCookies },
              },
            )
          ).status,
          404,
        );
        await stop(diagnosticReplica);
        const beforeWorker = (await admin.adminOperations()).data;
        assert.equal(beforeWorker.jobs.length, 12);
        assert.equal(beforeWorker.mail_delivery_configured, false);
        assert.equal(beforeWorker.mail_pending, 1);
        assert.equal(beforeWorker.mail_due, 0);
        assert.equal(beforeWorker.mail_retrying, 1);
        assert.equal(beforeWorker.mail_accepted_last_day, 1);
        assert.equal(beforeWorker.mail_rejected_last_day, 1);
        assert.equal(beforeWorker.mail_expired_last_day, 1);
        assert.equal(beforeWorker.mail_failed_last_day, 2);
        assert(
          beforeWorker.jobs.every((job) => job.outcome == null && job.stale),
        );
        assert(beforeWorker.booking_notifications_due > 0);
        assert.equal(beforeWorker.booking_notifications_scheduled, 1);
        assert.equal(beforeWorker.booking_notifications_retrying, 1);
        assert.equal(
          Date.parse(beforeWorker.oldest_booking_notification_due_at),
          Date.parse("2000-01-01T00:00:00Z"),
        );
        assert.equal(beforeWorker.announcements_due, 1);
        assert.equal(beforeWorker.announcements_scheduled, 0);
        assert.equal(beforeWorker.next_announcement_at, null);
        outbox(`
          UPDATE conversation_abuse_reviews SET created_at=clock_timestamp()-interval '2 days'
          WHERE report_id=${reviewedReport.id};
          UPDATE conversation_abuse_reports SET evidence_hold=true WHERE id=${reviewedReport.id};
        `);
        assert.equal(
          outbox("SELECT count(*) FROM expire_chat_moderation_evidence(true)"),
          "0",
        );
        outbox(
          "INSERT INTO chat_evidence_retention_policy(retain_days) VALUES(1)",
        );
        assert.equal(
          outbox("SELECT count(*) FROM expire_chat_moderation_evidence(false)"),
          "0",
        );
        outbox(
          `UPDATE conversation_abuse_reports SET evidence_hold=false WHERE id=${reviewedReport.id}`,
        );
        assert.equal(
          outbox("SELECT expire_chat_moderation_evidence(true)"),
          reviewedReport.id,
        );
        assert.equal(
          outbox(
            `SELECT evidence_expired_at IS NULL FROM conversation_abuse_reports WHERE id=${reviewedReport.id}`,
          ),
          "t",
        );
        outbox(`
          UPDATE users SET status='suspended', suspended_until=clock_timestamp()-interval '1 hour'
          WHERE id='${managedId}';
        `);
        outbox(`
          INSERT INTO worker_job_health(job,last_finished_at,last_succeeded_at,outcome)
          VALUES ('broadcast',clock_timestamp()-interval '1 minute',
                  clock_timestamp()-interval '1 minute','ok');
          CREATE FUNCTION reject_fixture_broadcast_delivery() RETURNS trigger
          LANGUAGE plpgsql AS $$
          BEGIN
            RAISE EXCEPTION 'Synthetic broadcast delivery failure';
          END;
          $$;
          CREATE TRIGGER reject_fixture_broadcast_delivery
          BEFORE UPDATE ON support_broadcasts FOR EACH ROW
          WHEN (NEW.id='${broadcast.id}' AND NEW.status='delivered')
          EXECUTE FUNCTION reject_fixture_broadcast_delivery();
        `);
        const stale = (await admin.adminOperations()).data.jobs.find(
          (job) => job.job === "broadcast",
        );
        assert.equal(stale.outcome, "ok");
        assert.equal(stale.stale, true);
        const broadcastRow = async (status) => {
          const response = await fetch(webOrigin + operationsPath, {
            headers: { Cookie: adminCookies },
          });
          assert.equal(response.status, 200);
          assert.match(
            await response.text(),
            new RegExp(`>broadcast</th><td[^>]*>${status}</td>`),
          );
        };
        await broadcastRow("Stale");
        const worker = start(path.join(bins, "worker"), [], {
          cwd: backend,
          env,
        });
        let failedBroadcast;
        for (let attempt = 0; attempt < 80; attempt++) {
          failedBroadcast = (await admin.adminOperations()).data.jobs.find(
            (job) => job.job === "broadcast",
          );
          if (failedBroadcast.outcome === "error") break;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        assert.equal(failedBroadcast.outcome, "error");
        assert.equal(failedBroadcast.stale, false);
        assert.equal(
          failedBroadcast.last_succeeded_at,
          stale.last_succeeded_at,
        );
        await broadcastRow("Failed");
        assert.equal((await guest.announcements()).data.unread, 0);
        assert.equal(
          outbox(
            `SELECT count(*) FROM support_broadcast_recipients WHERE broadcast_id='${broadcast.id}'`,
          ),
          "0",
        );
        outbox(`
          DROP TRIGGER reject_fixture_broadcast_delivery ON support_broadcasts;
          DROP FUNCTION reject_fixture_broadcast_delivery();
        `);
        for (let i = 0; i < 100; i++) {
          if (worker.exitCode !== null)
            throw new Error("Announcement worker exited");
          if ((await guest.announcements()).data.unread === 1) break;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        let observedJobs;
        for (let attempt = 0; attempt < 40; attempt++) {
          observedJobs = (await admin.adminOperations()).data.jobs;
          if (observedJobs.every((job) => !job.stale && job.outcome === "ok"))
            break;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        assert.equal(
          observedJobs.find((job) => job.job === "support_sla").outcome,
          "ok",
        );
        r = await fetch(automationApi, { headers: { Cookie: adminCookies } });
        const automationAfter = (await r.json()).data;
        assert.equal(automationAfter.candidates.length, 0);
        assert.equal(
          automationAfter.executions[0].ticket_id,
          escalationTicketId,
        );
        assert.equal(
          (await guest.ticket(escalationTicketId)).data.ticket.priority,
          "high",
        );
        assert.equal(
          observedJobs.find((job) => job.job === "request_diagnostics").outcome,
          "ok",
        );
        assert.equal(
          outbox(
            `SELECT count(*) FROM failed_requests WHERE request_id='${failedRequestId}'`,
          ),
          "0",
        );
        const broadcastJob = observedJobs.find(
          (job) => job.job === "broadcast",
        );
        assert.equal(broadcastJob.outcome, "ok");
        assert.equal(broadcastJob.stale, false);
        assert.ok(broadcastJob.last_succeeded_at);
        assert.ok(
          Date.parse(broadcastJob.last_succeeded_at) >
            Date.parse(failedBroadcast.last_succeeded_at),
        );
        await broadcastRow("Succeeded");
        assert.equal(
          observedJobs.find((job) => job.job === "account_enforcement").outcome,
          "ok",
        );
        const automaticallyRestored = (await admin.adminAccount(managedId))
          .data;
        assert.equal(automaticallyRestored.account.status, "active");
        assert.equal(automaticallyRestored.account.suspended_until, null);
        assert.equal(
          automaticallyRestored.audit[0].action,
          "suspension_expired",
        );
        assert.equal(
          observedJobs.find((job) => job.job === "chat_retention").outcome,
          "ok",
        );
        r = await fetch(reportsApi + "?state=substantiated", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(
          observedJobs.find((job) => job.job === "review_retention").outcome,
          "ok",
        );
        assert.equal(
          observedJobs.find((job) => job.job === "listing_retention").outcome,
          "ok",
        );
        const expiredReport = (await r.json()).data[0];
        assert.equal(expiredReport.id, reviewedReport.id);
        assert.equal(expiredReport.reported_body, null);
        assert.equal(expiredReport.review_reason, null);
        assert.equal(expiredReport.reason, null);
        assert.equal(expiredReport.current_body, null);
        assert(expiredReport.evidence_expired_at);
        r = await fetch(webOrigin + "/admin/chat-reports?state=substantiated", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        const expiredHtml = await r.text();
        assert.match(expiredHtml, /Report evidence expired/);
        assert.doesNotMatch(
          expiredHtml,
          /Where should we meet|Synthetic review reason/,
        );
        assert.equal(expiredReport.reviewer_id, reviewedReport.reviewer_id);
        assert.equal(
          outbox(`SELECT count(*) FROM identity_audit
          WHERE action='chat_report_message_removed' AND subject_id='chat-report:${reviewedReport.id}' AND detail=''`),
          "1",
        );
        assert.equal(
          outbox("SELECT count(*) FROM expire_chat_moderation_evidence(false)"),
          "0",
        );

        r = await fetch(webOrigin + auditExportPath, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.equal(r.headers.get("cache-control"), "private, no-store");
        const expiredAuditCsv = await r.text();
        for (const action of [
          "chat_report_substantiated",
          "chat_report_escalated",
          "chat_report_message_removed",
        ]) {
          assert.ok(expiredAuditCsv.includes(action), action);
        }
        assert.equal(expiredAuditCsv.trim().split("\r\n").length, 4);
        assert.doesNotMatch(
          expiredAuditCsv,
          /Where should we meet|Changed after moderator review|Synthetic review reason|Remove confirmed test content/,
        );

        await assert.rejects(managed.me(), (e) => e.status === 401);
        r = await fetch(webOrigin + operationsPath, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        const operationsHtml = await r.text();
        assert.match(operationsHtml, /Background jobs/);
        assert.match(operationsHtml, /Development mailbox/);
        assert.match(
          operationsHtml,
          /Accepted by provider in the last 24 hours/,
        );
        assert(!operationsHtml.includes("Private fixture body"));
        assert.equal(
          observedJobs.find((job) => job.job === "mail").outcome,
          "ok",
        );
        assert.match(
          operationsHtml,
          /role="region" aria-labelledby="background-jobs" tabindex="0"/,
        );

        assert.match(operationsHtml, /Scheduled for later<\/dt><dd>1<\/dd>/);
        assert.match(operationsHtml, /Retrying<\/dt><dd>1<\/dd>/);
        const waitingRetry = (await admin.adminOperations()).data;
        assert.equal(waitingRetry.announcements_due, 0);
        assert.equal(waitingRetry.announcements_scheduled, 0);
        assert.equal(waitingRetry.next_announcement_at, null);
        assert.equal(waitingRetry.booking_notifications_due, 0);
        assert.equal(waitingRetry.oldest_booking_notification_due_at, null);

        outbox(`
          UPDATE booking_outbox SET next_attempt_at=clock_timestamp()
          WHERE delivered_at IS NULL AND attempts=2
        `);
        let settled;
        for (let attempt = 0; attempt < 80; attempt++) {
          settled = (await admin.adminOperations()).data;
          if (settled.booking_notifications_retrying === 0) break;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        assert.equal(settled.booking_notifications_retrying, 0);
        assert.equal(settled.booking_notifications_due, 0);
        assert.equal(settled.booking_notifications_scheduled, 0);
        assert.equal(
          outbox(`
          SELECT count(*) FROM booking_outbox o
          WHERE o.attempts=2 AND o.delivered_at IS NOT NULL
            AND EXISTS (SELECT FROM booking_notifications n WHERE n.event_id=o.event_id)
        `),
          "1",
        );

        assert.equal((await guest.announcements()).data.unread, 1);
        assert.equal((await native.announcements()).data.unread, 0);
        r = await fetch(webOrigin + announcementPath, {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Synthetic traveler announcement/);
        r = await form(
          announcementPath,
          { intent: "read", id: broadcast.id, csrf: guestCsrf },
          guestCookies,
        );
        assert.equal(r.status, 303);
        assert.equal((await guest.announcements()).data.unread, 0);
        const stats = (await admin.staffBroadcasts()).data[0];
        assert.equal(stats.recipients, 1);
        assert.equal(stats.reads, 1);
        const paymentPage = bookingRoute + "/payment";
        r = await fetch(webOrigin + paymentPage + "?status=paid", {
          headers: { Cookie: guestCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /No payment recorded/);
        r = await form(
          paymentPage,
          {
            csrf: guestCsrf,
            key: randomUUID(),
            intent: "offline",
            reference: "Synthetic offline receipt",
          },
          guestCookies,
        );
        assert.equal(r.status, 303);
        assert.equal(
          (await guest.payment(bookingId)).data.payment.state,
          "offline_submitted",
        );
        const evidence = await native.changeBooking(bookingId, {
          idempotency_key: randomUUID(),
          action: "report_offline_payment",
          reason: "Synthetic receipt verified",
        });
        assert.equal(evidence.data.payment_state, "offline_reported");
        assert.equal(
          (await guest.payment(bookingId)).data.payment.state,
          "offline_confirmed",
        );
        const cancelled = await guest.changeBooking(bookingId, {
          idempotency_key: randomUUID(),
          action: "cancel",
          reason: null,
        });
        assert.equal(cancelled.data.status, "cancelled");
        assert.equal(
          (
            await fetch(webOrigin + calendarExport, {
              headers: { Cookie: guestCookies },
            })
          ).status,
          409,
        );
        const afterCancellation = (
          await admin.adminReport(serviceFrom, serviceTo)
        ).data.utilization;
        assert.equal(afterCancellation.shared_seats_capacity, 8);
        assert.equal(afterCancellation.shared_seats_booked, 0);
        const capacityHistory = outbox(`
          BEGIN;
          UPDATE inventory_departures SET capacity=10 WHERE resource_id='${departureId}';
          UPDATE inventory_departures SET blocked=2 WHERE resource_id='${departureId}';
          UPDATE inventory_departures SET blocked=2 WHERE resource_id='${departureId}';
          UPDATE inventory_departures SET active=false WHERE resource_id='${departureId}';
          UPDATE inventory_departures SET active=true WHERE resource_id='${departureId}';
          UPDATE listings SET status='archived', published=false WHERE id=(
            SELECT listing_id FROM inventory_resources WHERE id='${departureId}'
          );
          SELECT json_agg(sellable_capacity ORDER BY revision)
          FROM inventory_capacity_history WHERE resource_id='${departureId}';
          ROLLBACK;
        `);
        assert.deepEqual(
          JSON.parse(
            capacityHistory.split("\n").find((line) => line.startsWith("[")),
          ),
          [8, 10, 8, null, 8, null],
        );
        assert.equal(cancelled.data.refund.status, "pending_offline_review");
        const partial = await admin.requestRefund(bookingId, {
          idempotency_key: randomUUID(),
          amount_minor: "10000",
          reason: "Synthetic partial refund",
        });
        assert.equal(partial.data.refunds[0].state, "review");
        r = await form(
          paymentPage,
          {
            csrf: adminCsrf,
            key: randomUUID(),
            intent: "confirm_offline_refund",
            refund_id: partial.data.refunds[0].id,
            evidence: "Synthetic external refund evidence",
          },
          adminCookies,
        );
        assert.equal(r.status, 303);
        assert.equal(
          (await guest.payment(bookingId)).data.refunds[0].state,
          "succeeded",
        );
        assert.equal((await native.finance()).data.available_minor, "0");
        const reportStart = new Date(Date.now() - 86400000).toISOString();
        const reportEnd = new Date(Date.now() + 86400000).toISOString();
        assert.equal((await fetch(webOrigin + "/admin/reports")).status, 401);
        await assert.rejects(
          guest.adminReport(reportStart, reportEnd),
          (e) => e.status === 403,
        );
        await assert.rejects(
          admin.adminReport(reportEnd, reportStart),
          (e) => e.status === 422,
        );
        const report = (await admin.adminReport(reportStart, reportEnd)).data;
        assert.equal(
          report.support_sla.find((row) => row.policy_version === 1).overdue,
          1,
        );
        assert(
          report.support_sla.find((row) => row.policy_version === null).opened >
            0,
        );

        assert.equal(report.gross_confirmed_minor, "316050");
        assert.deepEqual(
          report.payments.find((row) => row.method === "offline"),
          {
            method: "offline",
            collected_minor: "316050",
            refunded_minor: "10000",
            net_minor: "306050",
            undated_refunds: 0,
          },
        );
        assert.equal(
          report.payments.find((row) => row.method === "stripe")
            .collected_minor,
          "0",
        );
        assert.deepEqual(report.bookings, {
          holds_created: 1,
          submitted: 1,
          confirmed: 1,
          cancelled: 1,
          confirmed_after_submission: 1,
          cancelled_after_confirmation: 1,
        });
        assert.equal(report.provider_response.submitted, 1);
        assert.equal(report.provider_response.responded, 1);
        assert(
          Number.isInteger(report.provider_response.mean_response_seconds),
        );
        assert(report.provider_response.mean_response_seconds >= 0);
        await checkRequestReports({
          origin: webOrigin,
          admin,
          provider: native,
          traveler: guest,
          adminCookies,
          providerCookies: cookies,
          travelerCookies: guestCookies,
          from: reportStart,
          to: reportEnd,
          listingId,
          summary: report.provider_response,
        });
        assert(report.support.opened >= 1 && report.support.replied >= 1);
        assert(report.support.mean_first_reply_seconds >= 0);
        execFileSync(
          psql,
          [
            "-X",
            "-v",
            "ON_ERROR_STOP=1",
            "-c",
            `INSERT INTO support_tickets(id,requester_id,category,subject,created_at)
           SELECT fixture.id,u.id,'booking','Response target fixture',clock_timestamp()-fixture.age
           FROM users u CROSS JOIN (VALUES ('report-overdue',interval '2 hours'),('report-pending',interval '0 seconds')) fixture(id,age)
           WHERE u.email='booking-guest@example.test'`,
          ],
          { env: { ...pgEnv, PGDATABASE: name } },
        );
        await assert.rejects(
          admin.adminReport(reportStart, reportEnd, 0),
          (e) => e.status === 422,
        );
        const targetReport = (
          await admin.adminReport(reportStart, reportEnd, 1)
        ).data.support;
        assert.equal(targetReport.reply_target_hours, 1);
        assert(targetReport.within_target >= 1);
        assert(targetReport.missed_target >= 1);
        assert(targetReport.awaiting_deadline >= 1);
        assert.equal(
          targetReport.within_target +
            targetReport.missed_target +
            targetReport.awaiting_deadline,
          targetReport.opened,
        );
        const emptyPeriod = (
          await admin.adminReport(
            "2000-01-01T00:00:00Z",
            "2000-01-02T00:00:00Z",
          )
        ).data;
        assert.equal(emptyPeriod.historical_utilization, null);
        assert.equal(emptyPeriod.gross_confirmed_minor, "0");
        assert.equal(emptyPeriod.payments[0].net_minor, "0");
        assert.equal(
          emptyPeriod.support.mean_first_reply_seconds ?? null,
          null,
        );
        r = await fetch(webOrigin + "/admin/reports", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        const reportHtml = await r.text();
        assert.match(reportHtml, /Business-hours support SLA/);
        assert.match(
          reportHtml,
          /role="region" aria-labelledby="payment-totals" tabindex="0"/,
        );
        assert.match(reportHtml, /3,060\.50/);
        const exportPath = "/admin/reports/export";
        assert.match(reportHtml, /href="\/admin\/reports\/export\?from=/);
        assert.equal((await fetch(webOrigin + exportPath)).status, 401);
        const deniedExport = await fetch(webOrigin + exportPath, {
          headers: { Cookie: guestCookies },
        });
        assert.equal(deniedExport.status, 403);
        assert.equal(deniedExport.headers.get("Content-Disposition"), null);
        const exported = await fetch(
          webOrigin + exportPath + "?reply_target_hours=1",
          {
            headers: { Cookie: adminCookies },
          },
        );
        assert.equal(exported.status, 200);
        assert.match(exported.headers.get("Content-Type"), /^text\/csv/);
        assert.match(
          exported.headers.get("Content-Disposition"),
          /^attachment; filename="findotrip-report-/,
        );
        assert.match(exported.headers.get("Cache-Control"), /no-store/);
        const csv = await exported.text();
        assert.ok(csv.includes('"support_sla","overdue","1","1","count"'));
        assert.ok(csv.includes('"support","reply_target","","1","hours"'));
        assert.ok(
          csv.includes(
            '"payments","net_collected","offline","306050","PKR minor units"',
          ),
        );
        assert.ok(
          csv.includes('"provider_response","responded","","1","count"'),
        );
        assert.ok(
          csv.includes(
            '"provider_response","decision_rate","","100.0","percent"',
          ),
        );
        assert.ok(csv.includes('"bookings","ever_confirmed","","1","count"'));
        assert.ok(
          csv.includes(
            '"bookings","confirmed_after_submission","","1","count"',
          ),
        );
        assert.match(
          csv,
          /"bookings","post_confirmation_cancellation_rate","","100.0","percent"/,
        );

        const historicalFrom = "2020-01-01";
        const historicalTo = "2020-01-03";
        outbox(`
          UPDATE application_metadata SET value='2020-01-01T00:00:00Z'
          WHERE key='inventory_capacity_history_start';
          -- Keep the hold and submission before the historical confirmation.
          -- A current submission paired with a 2020 decision looks unanswered.
          UPDATE bookings SET created_at='2020-01-02T09:50:00Z',
            hold_expires_at='2020-01-02T10:05:00Z',
            submitted_at='2020-01-02T09:52:00Z',service_start='2020-01-02T12:00:00Z',
            service_end='2020-01-02T14:00:00Z' WHERE id='${bookingId}';
          UPDATE booking_events SET created_at=CASE status
            WHEN 'held' THEN '2020-01-02T09:50:00Z'::timestamptz
            WHEN 'requested' THEN '2020-01-02T09:52:00Z'::timestamptz
            WHEN 'confirmed' THEN '2020-01-02T10:00:00Z'::timestamptz
            ELSE '2020-01-02T13:00:00Z'::timestamptz END
          WHERE booking_id='${bookingId}' AND status IN ('held','requested','confirmed','cancelled');
          INSERT INTO inventory_capacity_history(resource_id,room_day,service_at,sellable_capacity,recorded_at)
          VALUES
            ('${departureId}',NULL,'2020-01-02T12:00:00Z',8,'2020-01-01T01:00:00Z'),
            ('${departureId}',NULL,'2020-01-02T12:00:00Z',6,'2020-01-02T09:00:00Z'),
            ('${departureId}',NULL,'2020-01-02T12:00:00Z',NULL,'2020-01-02T15:00:00Z'),
            ('rescheduled',NULL,'2020-01-02T12:00:00Z',90,'2020-01-01T01:00:00Z'),
            ('rescheduled',NULL,'2020-01-03T12:00:00Z',90,'2020-01-02T09:00:00Z'),
            ('archived',NULL,'2020-01-02T12:00:00Z',90,'2020-01-01T01:00:00Z'),
            ('archived',NULL,'2020-01-02T12:00:00Z',NULL,'2020-01-02T09:00:00Z'),
            ('room','2020-01-02','2020-01-01T19:00:00Z',4,'2020-01-01T01:00:00Z');
        `);
        const history = (
          await admin.adminReport(
            `${historicalFrom}T00:00:00+05:00`,
            `${historicalTo}T00:00:00+05:00`,
          )
        ).data.historical_utilization;
        assert.equal(
          Date.parse(history.from),
          Date.parse("2020-01-01T00:00:00Z"),
        );
        assert.deepEqual(history.totals, {
          room_nights_capacity: 4,
          room_nights_booked: 0,
          shared_seats_capacity: 6,
          shared_seats_booked: 2,
        });
        assert.equal(history.outcomes.shared_seats_no_show, 0);
        assert.equal(history.outcomes.shared_seats_completed, 0);
        outbox(`
          INSERT INTO booking_events(booking_id,status)
          VALUES ('${bookingId}','no_show');
        `);
        const noShowHistory = (
          await admin.adminReport(
            `${historicalFrom}T00:00:00+05:00`,
            `${historicalTo}T00:00:00+05:00`,
          )
        ).data.historical_utilization;
        assert.equal(noShowHistory.outcomes.shared_seats_no_show, 2);
        outbox(`
          UPDATE booking_events SET status='completed'
          WHERE booking_id='${bookingId}' AND status='no_show';
        `);
        const historicalQuery = `?from=${historicalFrom}&to=${historicalTo}`;
        const historicalCsv = await fetch(
          webOrigin + exportPath + historicalQuery,
          {
            headers: { Cookie: adminCookies },
          },
        );
        assert.equal(historicalCsv.status, 200);
        const historicalCsvBody = await historicalCsv.text();
        assert.match(
          historicalCsvBody,
          /"historical_utilization","individual_attendance","","unavailable",""/,
        );
        assert.match(
          historicalCsvBody,
          /"historical_utilization","shared_seats_booked","","2","seats"/,
        );
        assert.match(
          historicalCsvBody,
          /"historical_utilization","shared_seats_completed","","2","seats"/,
        );
        const historicalPage = await fetch(
          webOrigin + "/admin/reports" + historicalQuery,
          { headers: { Cookie: adminCookies } },
        );
        assert.equal(historicalPage.status, 200);
        assert.match(
          await historicalPage.text(),
          /Historical booked utilization/,
        );

        const emptyExport = await fetch(
          webOrigin + exportPath + "?from=2000-01-01&to=2000-01-02",
          {
            headers: { Cookie: adminCookies },
          },
        );
        assert.equal(emptyExport.status, 200);
        const emptyExportBody = await emptyExport.text();
        assert.ok(
          emptyExportBody.includes(
            '"support","mean_first_reply","","","seconds"',
          ),
        );
        assert.ok(
          emptyExportBody.includes(
            '"provider_response","decision_rate","","","percent"',
          ),
        );
        const invalidExport = await fetch(
          webOrigin + exportPath + "?from=2026-02-30&to=2026-03-02",
          {
            headers: { Cookie: adminCookies },
          },
        );
        assert.equal(invalidExport.status, 422);
        assert.equal(invalidExport.headers.get("Content-Disposition"), null);
        outbox(`
          INSERT INTO price_quotes(id,user_id,listing_id,configuration_version,snapshot)
          SELECT 'report-ledger',customer_id,b.listing_id,q.configuration_version,q.snapshot
          FROM bookings b JOIN price_quotes q ON q.id=b.quote_id
          WHERE b.id='${bookingId}';

          INSERT INTO bookings(id,quote_id,customer_id,provider_id,listing_id,kind,
            title,details,snapshot,policy,status,service_start,service_end,
            hold_expires_at,idempotency_key,created_at,submitted_at)
          SELECT 'report-ledger','report-ledger',customer_id,provider_id,listing_id,kind,
            title,details,snapshot || '{"total_minor":"120000"}',policy,'confirmed',
            '2021-01-03T10:00Z','2021-01-03T12:00Z','2021-01-01T10:10Z',
            'report-ledger','2021-01-01T09:59Z','2021-01-01T10:00Z'
          FROM bookings WHERE id='${bookingId}';
          INSERT INTO booking_events(booking_id,actor_id,status,created_at)
          SELECT id,provider_id,'confirmed','2021-01-01T10:02Z'
          FROM bookings WHERE id='report-ledger';

          INSERT INTO booking_payments(booking_id,method,state,gross_minor,currency,
            commission_bps,captured_at)
          VALUES ('report-ledger','stripe','captured',120000,'PKR',0,'2021-01-01T11:00Z');
          INSERT INTO finance_refunds(id,booking_id,amount_minor,state,reason)
          VALUES ('report-dated','report-ledger',10000,'succeeded','Synthetic report refund'),
                 ('report-undated','report-ledger',4000,'succeeded','Synthetic report refund'),
                 ('report-boundary','report-ledger',7000,'succeeded','Synthetic report refund'),
                 ('report-failed','report-ledger',3000,'failed','Synthetic report refund');
          INSERT INTO finance_transfers(id,provider_id,currency,debit,credit,amount_minor,created_at)
          SELECT 'refund:' || fixture.id,b.provider_id,'PKR','held_funds','gateway_clearing',
                 fixture.amount,fixture.recorded
          FROM bookings b CROSS JOIN (
              VALUES ('report-dated',10000,'2021-01-01T12:00Z'::timestamptz),
                     ('report-boundary',7000,'2021-01-02T00:00Z'::timestamptz)
          ) fixture(id,amount,recorded)
          WHERE b.id='report-ledger';

          INSERT INTO support_tickets(id,requester_id,category,subject,created_at)
          SELECT fixture.id,b.customer_id,'booking','Synthetic report ticket','2021-01-01T10:00Z'
          FROM bookings b CROSS JOIN (VALUES ('report-met'),('report-late'),('report-unanswered')) fixture(id)
          WHERE b.id='report-ledger';
          INSERT INTO support_replies(ticket_id,author_id,staff,body,created_at)
          SELECT fixture.id,b.provider_id,fixture.staff,'Synthetic report reply',fixture.recorded
          FROM bookings b CROSS JOIN (
              VALUES ('report-met',false,'2021-01-01T10:05Z'::timestamptz),
                     ('report-met',true,'2021-01-01T11:00Z'::timestamptz),
                     ('report-met',true,'2021-01-01T13:00Z'::timestamptz),
                     ('report-late',true,'2021-01-01T12:00Z'::timestamptz)
          ) fixture(id,staff,recorded)
          WHERE b.id='report-ledger';
        `);
        const ledgerReport = (
          await admin.adminReport(
            "2021-01-01T00:00:00Z",
            "2021-01-02T00:00:00Z",
            1,
          )
        ).data;
        assert.equal(ledgerReport.gross_confirmed_minor, "120000");
        assert.deepEqual(
          ledgerReport.payments.find((row) => row.method === "stripe"),
          {
            method: "stripe",
            collected_minor: "120000",
            refunded_minor: "10000",
            net_minor: "110000",
            undated_refunds: 1,
          },
        );
        assert.deepEqual(ledgerReport.provider_response, {
          submitted: 1,
          responded: 1,
          mean_response_seconds: 120,
        });
        assert.deepEqual(ledgerReport.support, {
          opened: 3,
          replied: 2,
          mean_first_reply_seconds: 5400,
          reply_target_hours: 1,
          within_target: 1,
          missed_target: 2,
          awaiting_deadline: 0,
        });

        outbox(`
          INSERT INTO support_tickets(id,requester_id,category,subject,created_at,
            sla_policy_version,first_response_due_at,first_staff_response_at)
          SELECT fixture.id,b.customer_id,'booking','Synthetic SLA ticket','2021-01-01T10:00Z',
                1,'2021-01-01T19:00Z'::timestamptz + fixture.due,
                '2021-01-01T19:00Z'::timestamptz + fixture.reply
          FROM bookings b CROSS JOIN (VALUES
            ('sla-met',interval '-3 hours',interval '-3 hours'),
            ('sla-late',interval '-3 hours',interval '-2 hours'),
            ('sla-overdue',interval '-1 hour',NULL),
            ('sla-reopened',interval '-1 hour',NULL),
            ('sla-boundary',interval '0',interval '0'),
            ('sla-resolved',interval '-1 hour',NULL)
          ) fixture(id,due,reply)
          WHERE b.id='report-ledger';
          INSERT INTO support_events(ticket_id,actor_id,action,created_at)
          SELECT fixture.id,b.provider_id,fixture.action,fixture.recorded
          FROM bookings b CROSS JOIN (VALUES
            ('sla-reopened','resolved','2021-01-01T15:00Z'::timestamptz),
            ('sla-reopened','reopened','2021-01-01T16:00Z'),
            ('sla-resolved','resolved','2021-01-01T16:00Z'),
            ('sla-resolved','reopened','2021-01-01T19:00Z')
          ) fixture(id,action,recorded)
          WHERE b.id='report-ledger';
        `);
        const slaReport = (
          await admin.adminReport(
            "2021-01-01T00:00:00+05:00",
            "2021-01-02T00:00:00+05:00",
          )
        ).data.support_sla;
        assert.deepEqual(
          slaReport.find((row) => row.policy_version === 1),
          {
            policy_version: 1,
            opened: 6,
            met: 1,
            late: 1,
            overdue: 2,
            awaiting: 1,
            resolved_without_reply: 1,
          },
        );
        const slaCsvResponse = await fetch(
          webOrigin +
            exportPath +
            "?from=2021-01-01&to=2021-01-02&reply_target_hours=1",
          { headers: { Cookie: adminCookies } },
        );
        assert.equal(slaCsvResponse.status, 200);
        const slaCsv = await slaCsvResponse.text();
        for (const [metric, value, unit] of [
          ["opened", "9", "count"],
          ["replied", "2", "count"],
          ["within_target", "1", "count"],
          ["missed_target", "8", "count"],
          ["awaiting_deadline", "0", "count"],
          ["mean_first_reply", "5400", "seconds"],
        ]) {
          assert.ok(
            slaCsv.includes(`"support","${metric}","","${value}","${unit}"`),
            `Unexpected CSV value for ${metric}`,
          );
        }
        for (const [metric, value] of Object.entries({
          opened: 6,
          met: 1,
          late: 1,
          overdue: 2,
          awaiting: 1,
          resolved_without_reply: 1,
        })) {
          assert.ok(
            slaCsv.includes(`"support_sla","${metric}","1","${value}","count"`),
          );
        }

        outbox(`
          WITH cases(id,held_at,submitted_at,status) AS (VALUES
            ('conversion-unsubmitted','2021-01-01T10:00Z'::timestamptz,NULL::timestamptz,'expired'),
            ('conversion-early-cancel','2021-01-01T10:00Z','2021-01-01T10:01Z','cancelled'),
            ('conversion-late-cancel','2021-01-01T10:00Z','2021-01-01T10:01Z','cancelled'),
            ('conversion-submit-cutoff','2021-01-01T10:00Z','2021-01-01T19:00Z','requested'),
            ('conversion-confirm-cutoff','2021-01-01T10:00Z','2021-01-01T10:01Z','confirmed'),
            ('conversion-prior-hold','2020-12-31T18:59Z','2021-01-01T10:01Z','requested'),
            ('conversion-hold-cutoff','2021-01-01T19:00Z',NULL,'held')
          ), quotes AS (
            INSERT INTO price_quotes(id,user_id,listing_id,configuration_version,snapshot)
            SELECT cases.id,b.customer_id,b.listing_id,q.configuration_version,q.snapshot
            FROM bookings b JOIN price_quotes q ON q.id=b.quote_id CROSS JOIN cases
            WHERE b.id='report-ledger' RETURNING id
          )
          INSERT INTO bookings(id,quote_id,customer_id,provider_id,listing_id,kind,title,details,
            snapshot,policy,status,service_start,service_end,hold_expires_at,idempotency_key,
            created_at,submitted_at)
          SELECT cases.id,quotes.id,b.customer_id,b.provider_id,b.listing_id,b.kind,b.title,b.details,
            b.snapshot,b.policy,cases.status,b.service_start,b.service_end,b.hold_expires_at,cases.id,
            cases.held_at,cases.submitted_at
          FROM quotes JOIN cases USING(id) CROSS JOIN bookings b WHERE b.id='report-ledger';
          INSERT INTO booking_events(booking_id,status,created_at)
          VALUES ('conversion-early-cancel','cancelled','2021-01-01T10:02Z'),
                 ('conversion-late-cancel','confirmed','2021-01-01T10:02Z'),
                 ('conversion-late-cancel','cancelled','2021-01-01T10:03Z'),
                 ('conversion-confirm-cutoff','confirmed','2021-01-01T19:00Z');
        `);
        const conversion = (
          await admin.adminReport(
            "2021-01-01T00:00:00+05:00",
            "2021-01-02T00:00:00+05:00",
          )
        ).data.bookings;
        assert.deepEqual(conversion, {
          holds_created: 6,
          submitted: 4,
          confirmed: 2,
          cancelled: 2,
          confirmed_after_submission: 2,
          cancelled_after_confirmation: 1,
        });
        const conversionExport = await fetch(
          webOrigin + exportPath + "?from=2021-01-01&to=2021-01-02",
          { headers: { Cookie: adminCookies } },
        );
        assert.equal(conversionExport.status, 200);
        const conversionCsv = await conversionExport.text();
        for (const [metric, rate] of Object.entries({
          hold_submission_rate: "66.7",
          submission_confirmation_rate: "50.0",
          post_confirmation_cancellation_rate: "50.0",
        })) {
          assert.ok(
            conversionCsv.includes(
              `"bookings","${metric}","","${rate}","percent"`,
            ),
          );
        }

        const inventoryLoad =
          mode === "production" && process.env.FINDOTRIP_INVENTORY_LOAD === "1";
        let buyers;
        const measureInventory = async (kind, listingId, input) => {
          const clients = await (buyers ??= Promise.all(
            Array.from({ length: 12 }, async (_, index) => {
              const email = `inventory-buyer-${index}@example.test`;
              await publicApi.register({
                email,
                password,
                display_name: "Inventory Fixture Buyer",
              });
              await publicApi.verifyEmail(mail(email, "verify"));
              const credential = (
                await publicApi.mobileLogin({ email, password })
              ).data.access_token;
              return createApiClient({
                origin: apiOrigin,
                accessToken: () => credential,
              });
            }),
          ));
          const attempts = await Promise.all(
            clients.flatMap((client) =>
              Array.from({ length: 2 }, async () => ({
                client,
                quote: (await client.createQuote(listingId, input)).data,
              })),
            ),
          );
          const outcomes = await Promise.all(
            attempts.map(async ({ client, quote }) => {
              const start = performance.now();
              try {
                const booking = (
                  await client.createHold({
                    quote_id: quote.id,
                    idempotency_key: randomUUID(),
                    details: {
                      tour: {
                        kind,
                        lead_name: "Fixture Traveler",
                        participants: input.quantity,
                      },
                      property: {
                        kind,
                        guest_name: "Fixture Traveler",
                        guests: 1,
                      },
                      vehicle: {
                        kind,
                        driver_name: "Fixture Traveler",
                        passengers: 1,
                      },
                    }[kind],
                  })
                ).data;
                assert.equal(booking.status, "held");
                return { client, booking, elapsed: performance.now() - start };
              } catch (error) {
                assert.equal(error.status, 409);
                assert.equal(error.code, "INVENTORY_UNAVAILABLE");
                return {
                  client,
                  booking: null,
                  elapsed: performance.now() - start,
                };
              }
            }),
          );
          const winners = outcomes.filter(({ booking }) => booking);
          const resource = input.resource_id;
          assert.match(resource, /^[a-f0-9-]{36}$/);
          const allocation = {
            tour: `SELECT allocated FROM inventory_departures WHERE resource_id='${resource}'`,
            property: `SELECT string_agg(allocated::text,',' ORDER BY day) FROM inventory_days WHERE resource_id='${resource}'`,
            vehicle: `SELECT count(*) FROM inventory_vehicle_windows WHERE resource_id='${resource}' AND active AND kind='allocation'`,
          }[kind];
          assert.equal(
            winners.length,
            { tour: 4, property: 2, vehicle: 1 }[kind],
          );
          assert.equal(
            sql(allocation, name),
            { tour: "8", property: "2,2", vehicle: "1" }[kind],
          );
          await Promise.all(
            winners.map(({ client, booking }) =>
              client.changeBooking(booking.id, {
                action: "cancel",
                idempotency_key: randomUUID(),
              }),
            ),
          );
          assert.equal(
            sql(allocation, name),
            kind === "property" ? "0,0" : "0",
          );
          const sorted = outcomes
            .map(({ elapsed }) => elapsed)
            .toSorted((a, b) => a - b);
          const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
          console.log(
            `Inventory load (${kind}): ${sorted.length} attempts, ${winners.length} holds, p95 ${p95.toFixed(1)} ms`,
          );
          assert(
            p95 <= 2000,
            `Inventory p95 ${p95.toFixed(1)} ms exceeds 2,000 ms`,
          );
        };
        if (mode === "production" && process.env.PLAYWRIGHT_MODULE) {
          const applicants = [];
          for (const [capability, name, business] of [
            ["property_owner", "Browser Property Owner", "Browser Lodging"],
            ["vehicle_owner", "Browser Vehicle Owner", "Browser Rentals"],
          ]) {
            const email = capability + "@example.test";
            await publicApi.register({ email, password, display_name: name });
            await publicApi.verifyEmail(mail(email, "verify"));
            applicants.push({ capability, name, business, email, password });
          }
          await checkBrowserPersonas({
            origin: webOrigin,
            customer: { email: guestEmail, password, name: "Booking Guest" },
            guide: {
              email,
              password,
              name: "Updated Traveller",
            },
            administrator: {
              email: "admin@example.test",
              password,
              name: "Administrator",
            },
            applicants,
            tour: { listingId, ...input },
            fillUploadHistory: (id) => {
              assert.match(id, /^[0-9a-f-]{36}$/);
              // Simulate later initiated uploads without generating hundreds
              // of actual documents or bypassing media ownership on a save.
              sql(
                `
                INSERT INTO media_objects(id,owner_id,purpose,content_type,expected_size)
                SELECT 'pending-file-'||n,owner_id,'listing_image','image/png',128
                FROM listings CROSS JOIN generate_series(1,201) n
                WHERE id='${id}' AND kind='vehicle'
              `,
                name,
              );
            },
            measureInventory: inventoryLoad ? measureInventory : undefined,
            measureChats: loadStreams
              ? (bookings, customerPage) =>
                  checkConversationLoad({
                    bookings,
                    customerPage,
                    traveler: guest,
                    origins: [apiOrigin, replicaOrigin],
                    recordedCursor: (chat) => {
                      assert.match(chat, /^[0-9a-f-]{36}$/);
                      return sql(
                        `SELECT max(id)::text FROM conversation_events WHERE conversation_id='${chat}'`,
                        name,
                      );
                    },
                  })
              : undefined,
            reconcileOffline: (id, total, evidence) => {
              assert.match(id, /^[0-9a-f-]{36}$/);
              const record = JSON.parse(
                sql(
                  `SELECT json_build_object(
                    'state',b.status,'quoted',b.snapshot->>'total_minor',
                    'method',p.method,'payment',p.state,'gross',p.gross_minor::text,
                    'refund_count',count(r.id),'refunded',sum(r.amount_minor)::text,
                    'net',(p.gross_minor-sum(r.amount_minor))::text,
                    'evidence',max(r.offline_evidence),
                    'settled',EXISTS(SELECT 1 FROM finance_settlements s WHERE s.booking_id=b.id)
                  ) FROM bookings b JOIN booking_payments p ON p.booking_id=b.id
                  LEFT JOIN finance_refunds r ON r.booking_id=b.id AND r.state='succeeded'
                  WHERE b.id='${id}' GROUP BY b.id,p.booking_id`,
                  name,
                ),
              );
              assert.deepEqual(record, {
                state: "cancelled",
                quoted: total,
                method: "offline",
                payment: "offline_confirmed",
                gross: total,
                refund_count: 1,
                refunded: total,
                net: "0",
                evidence,
                settled: false,
              });
            },
            endService: (id) => {
              assert.match(id, /^[0-9a-f-]{36}$/);
              sql(
                `UPDATE bookings SET service_start=now()-interval '2 days',
                   service_end=now()-interval '1 day' WHERE id='${id}' AND status='confirmed'`,
                name,
              );
            },
          });
        }

        if (inventoryLoad) await measureInventory("tour", listingId, input);

        const matches = await publicApi.searchAvailability({
          listing_ids: [listingId],
          start: input.start,
          end: input.end,
          quantity: 2,
        });
        assert.equal(matches.data.length, 1);
        // The screen matrix can take longer than a quote's lifetime. Exercise
        // snapshot stability around this edit with a fresh, unexpired quote.
        const beforeBlock = (await native.createQuote(listingId, input)).data;
        assert.equal(beforeBlock.snapshot.total_minor, "316050");
        r = await form(
          "/inventory/" + listingId,
          { ...inventoryFields, version: "1", departure_0_blocked: "8" },
          cookies,
        );
        assert.equal(r.status, 302);
        assert.equal(
          (await publicApi.availability(listingId, input)).data.state,
          "blocked",
        );
        const afterBlock = (await native.quote(beforeBlock.id)).data;
        assert.equal(afterBlock.configuration_changed, true);
        assert.deepEqual(afterBlock.snapshot, beforeBlock.snapshot);
        r = await form(
          editRoute,
          { intent: "transition", csrf, revision: "1", action: "unpublish" },
          cookies,
        );
        assert.equal(r.status, 302);
        await assert.rejects(
          publicApi.listing(listingId),
          (e) => e.status === 404,
        );
        const adminListingRoute = "/listing-review?kind=tour&status=approved";
        const moderate = (action) =>
          form(
            adminListingRoute,
            {
              intent: "transition",
              csrf: adminCsrf,
              id: listingId,
              revision: "1",
              action,
              reason: "Acceptance moderation fixture",
            },
            adminCookies,
          );
        await assert.rejects(
          native.reviewListing(listingId, {
            expected_revision: 1,
            action: "publish",
            reason: "Unauthorized test",
          }),
          (e) => e.status === 403,
        );
        r = await moderate("publish");
        assert.equal(r.status, 302);
        assert.equal(r.headers.get("location"), adminListingRoute);
        assert.equal((await moderate("feature")).status, 302);
        assert.equal((await publicApi.listing(listingId)).data.featured, true);
        assert.equal(
          (await publicApi.catalog("featured=true")).data.items[0].id,
          listingId,
        );
        r = await fetch(webOrigin + "/listing-review?featured=true", {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Acceptance moderation fixture/);
        assert.equal((await moderate("unfeature")).status, 302);
        assert.equal((await publicApi.catalog("featured=true")).data.total, 0);
        assert.equal((await moderate("feature")).status, 302);
        assert.equal((await moderate("unpublish")).status, 302);
        await assert.rejects(
          publicApi.listing(listingId),
          (e) => e.status === 404,
        );
        const hiddenSitemap = await fetch(listingSitemap);
        assert.equal(hiddenSitemap.status, 404);
        const moderated = (await native.ownedListing(listingId)).data;
        assert.equal(moderated.featured, false);
        assert.equal(moderated.status, "changes_requested");
        await assert.rejects(
          native.listingAction(listingId, {
            expected_revision: 1,
            action: "publish",
          }),
          (e) => e.status === 409,
        );
        const listingGate = (await admin.platformSettings()).data;
        assert.equal(
          (
            await pauseControl(
              "listing_submissions_paused",
              true,
              listingGate.revision,
            )
          ).status,
          303,
        );
        const retrySubmission = {
          intent: "transition",
          csrf,
          revision: "1",
          action: "submit",
        };
        r = await form(editRoute, retrySubmission, cookies);
        assert.equal(r.status, 503);
        assert.match(
          await r.text(),
          /New listing submissions are temporarily paused/,
        );
        assert.equal(
          (await native.ownedListing(listingId)).data.status,
          "changes_requested",
        );
        assert.equal(
          (
            await pauseControl(
              "listing_submissions_paused",
              false,
              listingGate.revision + 1,
            )
          ).status,
          303,
        );
        assert.equal(
          (await form(editRoute, retrySubmission, cookies)).status,
          302,
        );
        assert.equal(
          (await native.ownedListing(listingId)).data.status,
          "submitted",
        );
        assert.equal((await moderate("archive")).status, 302);
        assert.equal(
          (await native.ownedListing(listingId)).data.status,
          "archived",
        );
        assert.equal((await guest.booking(bookingId)).data.id, bookingId);
        execFileSync(path.join(bins, "catalog-fixtures"), [], {
          cwd: backend,
          env,
        });
        const property = (await publicApi.catalog("kind=property")).data
          .items[0];
        assert.match(property.id, /^[a-f0-9-]{36}$/);
        const spareId = randomUUID();
        execFileSync(
          psql,
          [
            "-X",
            "-v",
            "ON_ERROR_STOP=1",
            "-Atc",
            `INSERT INTO room_types(id,listing_id,details)
           SELECT '${spareId}',listing_id, details || jsonb_build_object('id','${spareId}','name','Acceptance spare room')
           FROM room_types WHERE listing_id='${property.id}' AND NOT archived LIMIT 1`,
          ],
          { env: { ...pgEnv, PGDATABASE: name }, encoding: "utf8" },
        );
        const roomReview = "/listing-review?kind=property";
        r = await fetch(webOrigin + roomReview, {
          headers: { Cookie: adminCookies },
        });
        assert.equal(r.status, 200);
        assert.match(await r.text(), /Archive a room type/);
        r = await form(
          roomReview,
          {
            intent: "transition",
            csrf: adminCsrf,
            id: property.id,
            revision: String(property.revision),
            action: "archive_room",
            room_id: spareId,
            reason: "Acceptance room inspection",
          },
          adminCookies,
        );
        assert.equal(r.status, 302);
        await assert.rejects(
          publicApi.listing(property.id),
          (e) => e.status === 404,
        );
        const propertyReview = (await admin.adminListings("kind=property")).data
          .items[0];
        assert.equal(propertyReview.status, "changes_requested");
        assert.equal(propertyReview.property.rooms.length, 1);
        assert.match(
          propertyReview.history[0].reason,
          /Acceptance room inspection/,
        );
        // An installed native client can rotate without any browser Origin/cookie state.
        tokens = (await publicApi.mobileRefresh(tokens.refresh_token)).data;
        assert.equal((await native.me()).data.email, email);
        const signedInReset = await fetch(webOrigin + "/reset", {
          headers: { Cookie: cookies },
          redirect: "manual",
        });
        assert.equal(signedInReset.status, 302);
        assert.equal(
          signedInReset.headers.get("location"),
          "/account#change-password",
        );
        r = await form("/account", { intent: "logout", csrf }, cookies);
        assert.equal(r.status, 302);
        assert.equal(r.headers.getSetCookie().length, 2);
        assert(r.headers.getSetCookie().every((c) => c.includes("Max-Age=0")));
        assert.equal(
          (
            await fetch(webOrigin + "/api/v1/me", {
              headers: { Cookie: cookies },
            })
          ).status,
          401,
        );
        const resetPage = await fetch(webOrigin + "/reset");
        assert.equal(resetPage.status, 200);
        assert.match(resetPage.headers.get("cache-control"), /no-store/);
        assert.doesNotMatch(await resetPage.text(), /Verify your email/);
        const requestMessage = /If eligible, reset instructions have been sent/;
        const unknown = await form("/reset", {
          intent: "forgot",
          email: "unknown-recovery@example.test",
        });
        assert.equal(unknown.status, 200);
        assert.match(await unknown.text(), requestMessage);
        const resetTemplate = {
          email_template: "reset",
          revision: "1",
          subject: "Reset your FindoTrip password",
          introduction: "Contact support if you need help.",
          reason: "Synthetic reset template",
        };
        assert.equal(
          (
            await form(
              settingsRoute,
              { ...resetTemplate, csrf: guestCsrf },
              guestCookies,
            )
          ).status,
          403,
        );
        assert.equal(
          (
            await form(
              settingsRoute,
              { ...resetTemplate, csrf: adminCsrf },
              adminCookies,
            )
          ).status,
          303,
        );
        r = await form("/reset", { intent: "forgot", email });
        assert.equal(r.status, 200);
        assert.match(await r.text(), requestMessage);
        const resetMail = JSON.parse(op("mailbox", email)).find(
          (message) => message.subject === resetTemplate.subject,
        );
        assert(resetMail);
        assert.match(resetMail.body, /Contact support if you need help/);
        assert.match(resetMail.body, /single-use token within 30 minutes/);
        const reset = resetMail.body.split(/\s+/)[3];
        r = await form("/reset", {
          intent: "reset",
          token: ` ${reset} `,
          password: "replacement password 456",
        });
        assert.equal(r.status, 200);
        assert.match(r.headers.get("cache-control"), /no-store/);
        const success = await r.text();
        assert.match(success, /Password reset\. Sign in again on each device/);
        assert.match(
          success,
          /role="status"[^>]*>[^<]*<a [^>]*href="\/login"[^>]*>Sign in<\/a>/,
        );
        assert(!success.includes(reset));
        assert.doesNotMatch(success, /name="token"/);
        await assert.rejects(native.me(), (e) => e.status === 401);
        r = await form("/reset", {
          intent: "reset",
          token: reset,
          password: "replacement password 456",
        });
        assert.equal(r.status, 401);
        assert.match(await r.text(), /This reset token is invalid or expired/);
        r = await form("/login", { intent: "login", email, password });
        assert.equal(r.status, 401);
        r = await form("/login", {
          intent: "login",
          email,
          password: "replacement password 456",
        });
        assert.equal(r.status, 302);
        assert.equal(r.headers.get("location"), "/account");
        if (
          mode === "production" &&
          process.env.FINDOTRIP_CATALOG_LOAD === "1"
        ) {
          sql(
            `
            INSERT INTO listings(id,owner_id,kind,title,description,city,country,amenities,currency,
                rate_minor,status,published,approved_revision)
            SELECT 'catalog-load-'||n,l.owner_id,'property','Scale fixture '||n,l.description,
                (ARRAY['Gilgit','Hunza','Islamabad'])[1+n%3],l.country,l.amenities,'PKR',
                100000+n,'approved',true,1
            FROM listings l CROSS JOIN generate_series(1,2400) n WHERE l.id='${property.id}';
            INSERT INTO property_details(listing_id,details)
            SELECT 'catalog-load-'||n,p.details FROM property_details p
              CROSS JOIN generate_series(1,2400) n WHERE p.listing_id='${property.id}';
            INSERT INTO room_types(id,listing_id,details)
            SELECT 'scale-room-'||n,'catalog-load-'||n,
              r.details || jsonb_build_object('id','scale-room-'||n)
            FROM (SELECT details FROM room_types WHERE listing_id='${property.id}'
                  AND NOT archived ORDER BY id LIMIT 1) r CROSS JOIN generate_series(1,2400) n;
            ANALYZE room_types;
            ANALYZE listings;
          `,
            name,
          );
          const page2 = await fetch(
            webOrigin +
              "/date-search?" +
              new URLSearchParams({
                kind: "property",
                city: "Hunza",
                page: "2",
                start: serviceDate,
                end: new Date(Date.parse(serviceDate) + 86400000)
                  .toISOString()
                  .slice(0, 10),
                quantity: "1",
              }),
          );
          assert.equal(page2.status, 200);
          const markup = (await page2.text()).replaceAll("<!-- -->", "");
          assert.match(
            markup,
            /Page 2 · Checked 20 of 8[0-9]{2} published listings/,
          );
          assert.match(markup, /href="[^"]*page=3"[^>]*>Next/);
          assert.match(markup, /href="[^"]*page=1"[^>]*>Previous/);
          const latencies = [];
          const search = async (index) => {
            const city = ["Gilgit", "Hunza", "Islamabad"][index % 3];
            const page = (index % 5) + 1;
            const sort = index % 2 ? "price_asc" : "price_desc";
            const query = new URLSearchParams({
              q: "Scale fixture",
              kind: "property",
              city,
              page: String(page),
              per_page: "12",
              sort,
            });
            const start = performance.now();
            const result = (await publicApi.catalog(query.toString())).data;
            const elapsed = performance.now() - start;
            assert.equal(result.total, 800);
            assert.equal(result.page, page);
            assert.equal(result.items.length, 12);
            assert(
              result.items.every(
                (item) => item.city === city && item.kind === "property",
              ),
            );
            const rates = result.items.map((item) => Number(item.rate_minor));
            assert.deepEqual(
              rates,
              rates.toSorted((a, b) => (sort === "price_asc" ? a - b : b - a)),
            );
            return elapsed;
          };
          await Promise.all([search(0), search(1), search(2)]);
          await Promise.all(
            Array.from({ length: 12 }, (_, worker) =>
              (async () => {
                for (let repeat = 0; repeat < 10; repeat++)
                  latencies.push(await search(worker * 10 + repeat));
              })(),
            ),
          );
          const sorted = latencies.toSorted((a, b) => a - b);
          const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
          console.log(
            `Catalog load: ${sorted.length} requests, p95 ${p95.toFixed(1)} ms`,
          );
          assert(p95 <= 500, `Catalog p95 ${p95.toFixed(1)} ms exceeds 500 ms`);
        }
        if (
          mode === "production" &&
          process.env.FINDOTRIP_WORKER_LOAD === "1"
        ) {
          const adminId = (await admin.me()).data.id;
          assert.match(adminId, /^[0-9a-f-]{36}$/);
          assert.equal(worker.exitCode, null);
          const secondWorker = start(path.join(bins, "worker"), [], {
            cwd: backend,
            env,
          });
          sql(
            `
            INSERT INTO users(id,email,password_hash,display_name,email_verified,preferences)
            SELECT 'broadcast-load-user-'||n,'broadcast-load-'||n||'@example.test','!','Load fixture',
                   true,jsonb_build_object('support_announcements',n<=500)
            FROM generate_series(1,600) n;
          `,
            name,
          );
          const started = performance.now();
          sql(
            `
            INSERT INTO support_broadcasts(id,author_id,request_key,audience,subject,body,scheduled_at)
            SELECT 'broadcast-load-job-'||n,'${adminId}',gen_random_uuid(),'travelers',
                   'Worker workload','Synthetic load fixture',clock_timestamp()
            FROM generate_series(1,30) n;
          `,
            name,
          );
          let delivered = 0;
          while (performance.now() - started < 25_000) {
            assert.equal(worker.exitCode, null);
            assert.equal(secondWorker.exitCode, null);
            delivered = Number(
              sql(
                `
              SELECT count(*) FROM support_broadcasts
              WHERE id LIKE 'broadcast-load-job-%' AND status='delivered'
            `,
                name,
              ),
            );
            if (delivered === 30) break;
            await new Promise((resolve) => setTimeout(resolve, 200));
          }
          const elapsed = performance.now() - started;
          assert.equal(delivered, 30);
          assert(
            elapsed <= 25_000,
            `Announcement queue drained in ${elapsed} ms`,
          );
          assert.equal(
            sql(
              `
            SELECT count(*) FROM (
              SELECT b.id FROM support_broadcasts b
              JOIN support_broadcast_recipients r ON r.broadcast_id=b.id
              JOIN users u ON u.id=r.user_id AND u.id LIKE 'broadcast-load-user-%'
              WHERE b.id LIKE 'broadcast-load-job-%'
              GROUP BY b.id
              HAVING count(*)=500 AND count(DISTINCT u.id)=500
                AND bool_and(u.preferences->>'support_announcements'='true')
            ) verified
          `,
              name,
            ),
            "30",
          );
          console.log(
            `Announcement load: 30 jobs, 15000 fixture deliveries, drained in ${elapsed.toFixed(1)} ms`,
          );
        }
      } finally {
        for (const child of children.reverse()) await stop(child);
        sql(`DROP DATABASE ${name} WITH (FORCE)`);
        await new Promise((resolve) => geocoder.close(resolve));
        rmSync(mediaRoot, { recursive: true, force: true });
      }
    },
  );
}
