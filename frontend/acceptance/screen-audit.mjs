import assert from "node:assert/strict";
import { inspectTextSizing } from "./text-sizing.mjs";

// Run against real sessions in the isolated production browser journey.
// Loading axe from disk avoids a network dependency and ships no auditing code.
const screens = {
  public: [
    "/",
    "/catalog",
    "/catalog?city=unlisted",
    "/date-search",
    "/login",
    "/reset",
    "/register",
    "/support",
    "/about",
    "/careers",
    "/contact",
    "/help",
    "/tips",
    "/status",
    "/weather",
    "/currency",
    "/account-appeal",
    "/cookies",
    "/privacy",
    "/team",
    "/press",
    "/investors",
    "/accessibility",
  ],
  administrator: [
    "/admin/overview",
    "/admin/overview?days=90",
    "/admin",
    "/admin?status=approved",
    "/admin/operations",
    "/admin/accounts",
    "/admin/bookings",
    "/admin/bookings/calendar",
    "/admin/reports",
    "/admin/reports/providers",
    "/admin/reports/providers?kind=property&waiting=true",
    "/admin/promotions",
    "/listing-review",
    "/admin/settings",
    "/admin/audit",
    "/admin/audit?category=settings&action=booking_holds_resumed",
    "/admin/audit?actor=system",
    "/admin/requests",
    "/admin/careers",
    "/admin/chat-reports",
    "/admin/inquiries",
    "/admin/support-automation",
    "/staff/tickets",
    "/staff/support",
    "/staff/broadcasts",
    "/admin/reviews",
    "/admin/reviews?filter=hidden",
    "/finance",
    "/finance?section=payouts",
    "/finance?section=disputes",
  ],
  provider: [
    "/manage",
    "/providers",
    "/manage/new/tour",
    "/manage/performance",
    "/manage/performance?waiting=true",
    "/finance?mine=true",
    "/finance?mine=true&section=payouts",
    "/finance?mine=true&section=disputes",
    "/manage/reviews",
    "/manage/reviews?filter=replied",
    "/bookings?provider=true",
  ],
  traveler: [
    "/workspace",
    "/bookings",
    "/account",
    "/tickets",
    "/announcements",
    "/chat",
    "/providers",
  ],
};

async function inspect(page, origin, route, width, privatePage, axePath) {
  const response = await page.goto(new URL(route, origin).href);
  assert.equal(response.status(), 200);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const result = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    heading: document.querySelectorAll("h1").length,
    main: document.querySelectorAll("main#main").length,
    title: document.title.trim(),
    titles: document.querySelectorAll("head title").length,
    robots: document.querySelector('meta[name="robots"]')?.content,
    canonical: document.querySelectorAll('link[rel="canonical"]').length,
  }));
  assert(result.title.includes("FindoTrip"), "Missing page title");
  assert.equal(result.titles, 1, "Expected one document title");
  assert.equal(result.heading, 1, "Expected one h1");
  assert.equal(result.main, 1, "Skip target must be the main landmark");
  assert.equal(result.width, width, "Page overflows the viewport");
  if (privatePage) {
    assert.equal(result.robots, "noindex");
    assert.equal(result.canonical, 0);
  }
  if (!axePath) return [];
  await page.addScriptTag({ path: axePath });
  return page.evaluate(async () => {
    const results = await globalThis.axe.run(document, {
      runOnly: {
        type: "tag",
        values: [
          "wcag2a",
          "wcag2aa",
          "wcag21a",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ],
      },
    });
    // Keep personal data, session material and whole HTML fragments out of logs.
    return results.violations.map(({ id, nodes }) => ({
      id,
      count: nodes.length,
      selector: nodes[0].target,
    }));
  });
}

export async function checkScreens({
  browser,
  origin,
  sessions,
  extra = {},
  axePath,
}) {
  const failures = [];
  let checked = 0;
  let scanned = 0;
  let textChecks = 0;
  for (const role of new Set([
    ...Object.keys(screens),
    ...Object.keys(extra),
  ])) {
    const routes = screens[role] ?? [];
    if (role !== "public")
      assert(
        sessions[role],
        "Private screen checks require a signed-in session",
      );
    const context = await browser.newContext({
      storageState: sessions[role],
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      page.on("pageerror", (error) =>
        failures.push({
          role,
          issue: error.name,
          route: new URL(page.url()).pathname,
        }),
      );
      for (const [width, colorScheme] of [
        [320, "light"],
        [768, "light"],
        [1366, "dark"],
      ]) {
        await page.setViewportSize({ width, height: 860 });
        await page.emulateMedia({ colorScheme });
        for (const route of [...routes, ...(extra[role] ?? [])]) {
          const axe = width === 768 ? undefined : axePath;
          const test = { role, route, width };
          try {
            const issues = await inspect(
              page,
              origin,
              route,
              width,
              role !== "public",
              axe,
            );
            for (const issue of issues) failures.push({ ...test, ...issue });
            if (axe) scanned++;
            if (process.env.FINDOTRIP_TEXT_LOAD === "1" && width !== 768) {
              for (const issue of await inspectTextSizing(page, width)) {
                failures.push({ ...test, ...issue });
              }
              textChecks++;
            }
            checked++;
          } catch (error) {
            failures.push({ ...test, issue: error.message.split("\n")[0] });
          }
        }
      }
    } finally {
      await context.close();
    }
  }
  console.log("Screen checks", {
    checked,
    scanned,
    textChecks,
    issues: failures.length,
  });
  assert.deepEqual(failures, []);
}
