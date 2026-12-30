import assert from "node:assert/strict";

export async function checkRequestReports({
  origin,
  admin,
  provider,
  traveler,
  adminCookies,
  providerCookies,
  travelerCookies,
  from,
  to,
  listingId,
  summary,
}) {
  const params = { from, to, kind: "tour" };
  const own = (await provider.requestReport("listings", params)).data;
  const staff = (await admin.requestReport("providers", params)).data;
  assert.equal(own.matches, 1);
  assert.equal(own.groups[0].id, listingId);
  assert.equal(staff.matches, 1);
  assert.equal(staff.groups[0].id, (await provider.me()).data.id);
  assert.deepEqual(staff.outcomes, own.outcomes);
  assert.equal(own.outcomes.accepted, 1);
  assert.equal(own.outcomes.cancelled, 0);
  assert.equal(
    own.outcomes.mean_response_seconds,
    summary.mean_response_seconds,
  );
  const empty = (
    await admin.requestReport("providers", { ...params, waiting: true })
  ).data;
  assert.deepEqual(empty.groups, []);
  assert.deepEqual(empty.outcomes, staff.outcomes);
  assert.equal(
    (await provider.requestReport("listings", { ...params, kind: "property" }))
      .data.outcomes.submitted,
    0,
  );
  for (const [base, grouping, session, other] of [
    ["/manage/performance", "listings", providerCookies, adminCookies],
    ["/admin/reports/providers", "providers", adminCookies, providerCookies],
  ]) {
    await assert.rejects(
      traveler.requestReport(grouping, params),
      (e) => e.status === 403,
    );
    for (const suffix of ["", "/export"]) {
      for (const [cookie, status] of [
        [null, 401],
        [travelerCookies, 403],
        [other, 403],
      ]) {
        const denied = await fetch(origin + base + suffix, {
          headers: cookie ? { Cookie: cookie } : {},
        });
        assert.equal(denied.status, status, base + suffix);
        assert.match(denied.headers.get("cache-control"), /no-store/);
        assert.equal(denied.headers.get("content-disposition"), null);
        assert(!(await denied.text()).includes(listingId));
      }
      const malformed = await fetch(
        origin + base + suffix + "?kind=tour&kind=vehicle",
        { headers: { Cookie: session } },
      );
      assert.equal(malformed.status, 422);
      assert.match(malformed.headers.get("cache-control"), /no-store/);
    }
    const get = (suffix) =>
      fetch(origin + base + suffix, { headers: { Cookie: session } });
    const page = await get("?kind=tour");
    assert.equal(page.status, 200, base);
    assert.match(page.headers.get("cache-control"), /no-store/);
    const markup = await page.text();
    assert.match(markup, /Request outcomes/);
    assert.match(markup, /Export this page/);
    assert.match(markup, /noindex/);
    const csv = await get("/export?kind=tour");
    assert.equal(csv.status, 200);
    assert.match(
      csv.headers.get("content-disposition"),
      new RegExp("findotrip-" + grouping + "-.*-page.csv"),
    );
    assert.match(csv.headers.get("content-type"), /^text\/csv/);
    assert.match(csv.headers.get("cache-control"), /no-store/);
    const [labels, row, tail] = (await csv.text()).split("\r\n");
    assert.equal(tail, "");
    assert(!/email|customer|phone|booking_id/.test(labels));
    assert(
      row.startsWith(
        '"' +
          grouping +
          '","' +
          (grouping === "providers" ? staff : own).groups[0].id +
          '",',
      ),
    );
    assert(
      row.endsWith(
        '"tour","false","1","1","0","0","0","0","0","' +
          summary.mean_response_seconds +
          '"',
      ),
    );
    const filtered = await get("/export?kind=tour&waiting=true");
    assert.equal(filtered.status, 200);
    assert.equal(await filtered.text(), labels + "\r\n");
  }
}

// Navigate from real, pending submissions before the provider accepts them.
export async function openWaitingRequest({
  origin,
  adminPage,
  providerPage,
  bookingUrl,
  kind,
  listingId,
}) {
  await adminPage.goto(origin + "/admin/reports");
  const start = await adminPage.locator('[name="from"]').inputValue();
  await adminPage.getByRole("link", { name: "View by provider" }).click();
  await adminPage.locator(".request-mix").waitFor();
  assert.equal(new URL(adminPage.url()).searchParams.get("from"), start);
  await adminPage
    .getByRole("navigation", { name: "Administration", exact: true })
    .locator('a[href="/admin/reports"][aria-current="page"]')
    .waitFor();
  await providerPage.goto(origin + "/manage");
  await providerPage
    .getByRole("link", { name: "Performance", exact: true })
    .click();
  await providerPage
    .getByRole("navigation", { name: "Provider", exact: true })
    .locator('a[href="/manage/performance"][aria-current="page"]')
    .waitFor();
  for (const [page, area] of [
    [adminPage, "admin"],
    [providerPage, "provider"],
  ]) {
    const waiting = page.getByRole("link", { name: "With requests waiting" });
    await waiting.focus();
    await page.keyboard.press("Enter");
    await page.locator("#groups:focus").waitFor();
    await page.locator('.request-filters [name="kind"]').selectOption(kind);
    await page.getByRole("button", { name: "Run report" }).click();
    await page.waitForURL(
      (url) =>
        url.searchParams.get("kind") === kind &&
        url.searchParams.get("waiting") === "true",
    );
    const href = new URL(bookingUrl).pathname + "?view=" + area;
    const row = page
      .locator(".request-row")
      .filter({ has: page.locator('a[href="' + href + '"]') });
    await row.locator("summary").click();
    await row.getByText(/Earliest unanswered request submitted/).waitFor();
    if (area === "provider")
      assert.equal(
        await row.locator("h3 a").getAttribute("href"),
        "/manage/" + listingId,
      );
    await row.getByRole("link", { name: /Open oldest request/ }).click();
    await page.waitForURL(origin + href);
  }
}
