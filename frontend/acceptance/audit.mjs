import assert from "node:assert/strict";
import { auditCsv } from "../app/lib/audit-csv.server.ts";
import { dateValue } from "../app/lib/local-time.ts";

// Called after a setting is changed between seeing a page and requesting its
// export. A missing actor or changed row must not silently widen the export.
export async function verifyAuditDownload({
  origin,
  markup,
  adminCookies,
  guestCookies,
  events,
  latest,
}) {
  const path = markup
    .match(/href="(\/admin\/audit\/export\?[^"]+)"/)?.[1]
    .replaceAll("&amp;", "&");
  assert(path);
  const url = new URL(path, origin);
  const get = (uri, cookie) =>
    fetch(uri, cookie ? { headers: { Cookie: cookie } } : {});
  assert.equal(url.searchParams.get("through"), events[0].id);
  assert.match(url.searchParams.get("stamp"), /^[\w-]{43}$/);
  assert.notEqual(latest.events[0].id, events[0].id);
  const exportPage = await get(url, adminCookies);
  assert.equal(exportPage.status, 200);
  assert.match(exportPage.headers.get("cache-control"), /no-store/);
  assert.match(exportPage.headers.get("content-type"), /^text\/csv/);
  const csv = await exportPage.text();
  assert.equal(csv, auditCsv(events));
  assert.doesNotMatch(
    csv,
    /Acceptance maintenance|Administrator|@example.test/i,
  );
  for (const [cookie, status] of [
    [guestCookies, 403],
    [null, 401],
  ]) {
    const denied = await get(url, cookie);
    assert.equal(denied.status, status);
    assert.equal(denied.headers.get("content-disposition"), null);
  }
  const changed = new URL(url);
  changed.searchParams.set("through", latest.events[0].id);
  const conflict = await get(changed, adminCookies);
  assert.equal(conflict.status, 409);
  assert.equal(conflict.headers.get("content-disposition"), null);
  for (const query of [
    "category=settings&category=moderation",
    "from=2026-02-01",
    "actor=bad/path",
    "through=99999999999999999999",
    "from=2026-02-29&to=2026-03-01",
    "subject=a&subject=b",
    "action=internal_only",
  ]) {
    const bad = await get(
      origin + "/admin/audit/export?" + query,
      adminCookies,
    );
    assert.equal(bad.status, 422, query);
    assert.equal(bad.headers.get("content-disposition"), null);
    assert.match(bad.headers.get("cache-control"), /no-store/);
  }
  const sample = events[0];
  const from = dateValue(sample.created_at);
  const to = new Date(Date.parse(from) + 86400000).toISOString().slice(0, 10);
  const pageQuery = new URLSearchParams({
    category: sample.category,
    action: sample.action,
    actor: sample.actor_id,
    subject: sample.subject_id,
    from,
    to,
  });
  const filtered = await get(
    origin + "/admin/audit/export?" + pageQuery,
    adminCookies,
  );
  assert.equal(filtered.status, 200);
  const matches = latest.events.filter(
    (e) =>
      dateValue(e.created_at) === from &&
      e.action === sample.action &&
      e.actor_id === sample.actor_id,
  );
  assert.equal(await filtered.text(), auditCsv(matches));
}

export async function checkAuditHistory(page, origin) {
  const original = page.viewportSize();
  try {
    await page.setViewportSize({ width: 390, height: 845 });
    const history = origin + "/admin/audit";
    assert.equal((await page.goto(history)).status(), 200);
    const toggle = page.getByRole("button", { name: "Filter history" });
    await toggle.waitFor();
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    await toggle.click();
    await page.getByLabel("Subject ID", { exact: true }).focus();
    await page.keyboard.press("Escape");
    await page.locator(".audit-toggle:focus").waitFor();
    await toggle.click();
    await page
      .getByRole("combobox", { name: "Category", exact: true })
      .selectOption("settings");
    const action = page.getByRole("combobox", { name: "Action", exact: true });
    await action.selectOption("booking_holds_resumed");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await page.locator("#audit-events-title:focus").waitFor();
    assert.equal(
      new URL(page.url()).searchParams.get("action"),
      "booking_holds_resumed",
    );
    const rows = page.locator(".audit-event");
    assert((await rows.count()) > 0);
    assert(
      (await rows.locator("h3").allTextContents()).every(
        (title) => title === "booking holds resumed",
      ),
    );
    await rows
      .first()
      .getByRole("link", { name: /Filter by actor/ })
      .click();
    await page.waitForURL((url) => !!url.searchParams.get("actor"));
    await rows
      .first()
      .getByRole("link", { name: /Filter by subject/ })
      .click();
    await page.waitForURL(
      (url) => url.searchParams.get("subject") === "platform_settings",
    );
    await page.getByRole("link", { name: /Remove filter, Actor/ }).click();
    await page.waitForURL((url) => !url.searchParams.has("actor"));
    await toggle.click();
    await page
      .getByRole("combobox", { name: "Category", exact: true })
      .selectOption("moderation");
    assert.equal(await action.inputValue(), "");
    await page
      .getByLabel("Subject ID", { exact: true })
      .fill("no-such-subject");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await page.getByText("No matching events", { exact: true }).waitFor();
    assert.equal(
      await page.getByRole("link", { name: /Export this page/ }).count(),
      0,
    );
    await page.getByRole("link", { name: "Show all events" }).click();
    await page.waitForURL(history);
    await page.setViewportSize({ width: 1380, height: 930 });
    const older = page.getByRole("link", { name: "Older events" });
    if (await older.count()) {
      await older.click();
      await page.waitForURL((url) => url.searchParams.has("before"));
      await page.locator("#audit-events-title:focus").waitFor();
      await page.getByRole("link", { name: "Latest events" }).click();
      await page.waitForURL(history);
    }
    await page.getByLabel("From", { exact: true }).fill("2026-12-01");
    await page.getByRole("button", { name: "Apply filters" }).click();
    await page
      .locator('[role="alert"]:focus')
      .filter({ hasText: "Choose both dates" })
      .waitFor();
    await page.getByRole("link", { name: "Reset filters" }).click();
    await page.waitForURL(history);
  } finally {
    await page.setViewportSize(original);
  }
}
