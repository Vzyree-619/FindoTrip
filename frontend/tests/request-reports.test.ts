import assert from "node:assert/strict";
import { test } from "node:test";
import { createApiClient } from "../../packages/api-client/src/index.ts";
import { isRequestReport } from "../../packages/api-client/src/validation/request-report.ts";
import { csvDocument } from "../app/lib/csv.server.ts";
import {
  reportWindow,
  requestReportFilters,
  requestReportQuery,
} from "../app/lib/report-window.ts";
import { destinationActive } from "../app/lib/workspace-navigation.ts";

test("date windows use Pakistan midnight across year and leap-day boundaries", () => {
  const midnight = Date.parse("2026-12-31T19:00:00Z");
  assert.equal(
    reportWindow(new URLSearchParams(), midnight - 1).to,
    "2027-01-01",
  );
  assert.deepEqual(reportWindow(new URLSearchParams(), midnight), {
    from: "2026-12-03",
    to: "2027-01-02",
    start: "2026-12-03T00:00:00+05:00",
    end: "2027-01-02T00:00:00+05:00",
    error: null,
  });
  for (const query of [
    "from=2024-02-29&to=2024-03-01",
    "from=2026-01-01&to=2026-04-04",
  ])
    assert.equal(reportWindow(new URLSearchParams(query)).error, null);
  for (const query of [
    "from=2025-02-29",
    "from=0000-12-01",
    "from=&to=",
    "from=2026-01-01&to=2026-04-05",
    "from=2026-01-01&to=2026-01-01",
    "from=2026-12-31&from=2026-12-31",
    "to=2026-12-30&to=2026-12-31",
  ])
    assert(reportWindow(new URLSearchParams(query), midnight).error);
});

test("request report links page by group and drop unrelated values", () => {
  const query = "?from=2026-01-01&to=2026-01-05&kind=tour&waiting=true";
  const filters = requestReportFilters(
    new URLSearchParams(query + "&after=p_1&email=private"),
  );
  assert.equal(filters.error, null);
  assert.equal(requestReportQuery(filters), query);
  assert.equal(requestReportQuery(filters, "p-2"), query + "&after=p-2");
  for (const invalid of [
    "after=",
    "after=" + "x".repeat(121),
    "after=x&after=y",
    "after=../account",
    "kind=stay",
    "kind=tour&kind=tour",
    "waiting=1",
    "waiting=true&waiting=true",
  ])
    assert(requestReportFilters(new URLSearchParams(invalid)).error);
  assert.equal(destinationActive("/manage/performance", "/manage"), false);
  assert(destinationActive("/manage/performance", "/manage/performance"));
  assert(destinationActive("/admin/reports/providers", "/admin/reports"));
  assert(!destinationActive("/admin/reports/providers", "/admin"));
});

const window = {
  from: "2026-01-01T00:00:00+05:00",
  to: "2026-01-05T00:00:00+05:00",
};
const outcomes = {
  submitted: 3,
  accepted: 1,
  declined: 0,
  cancelled: 0,
  expired: 1,
  decided_elsewhere: 0,
  awaiting: 1,
  mean_response_seconds: 0,
};
const oldest = { booking_id: "trip-9", submitted_at: "2026-01-01T19:00:00Z" };
const group = { id: "p-1", label: "Orchard", outcomes, oldest_waiting: oldest };
const report = {
  ...window,
  from: "2025-12-31T19:00:00Z",
  grouping: "listings",
  as_of: "2026-01-04T10:00:00Z",
  matches: 1,
  outcomes,
  groups: [group],
  next_after: null,
};
const envelope = (data: unknown) => ({ request_id: "test", data });

test("request reports reject scope, time, count, private-field and membership mismatches", () => {
  const valid = (change: object) =>
    isRequestReport(envelope({ ...report, ...change }), "listings", window);
  assert(valid({}));
  for (const change of [
    { grouping: "providers" },
    { from: "2025-12-30T19:00:00Z" },
    { as_of: "2025-12-30T19:00:00Z" },
    { matches: 0 },
    { matches: Number.MAX_SAFE_INTEGER + 1 },
    { next_after: "p-2" },
    { groups: [] },
    { matches: 2, groups: [group, group] },
    { contact: "private" },
    { outcomes: { ...outcomes, accepted: 2 } },
    { outcomes: { ...outcomes, accepted: 0, declined: 1 } },
    { outcomes: { ...outcomes, accepted: -1, declined: 2 } },
    { outcomes: { ...outcomes, mean_response_seconds: null } },
  ])
    assert(!valid(change), JSON.stringify(change));
  for (const change of [
    { id: "../hidden" },
    { customer_id: "private" },
    { oldest_waiting: null },
    { oldest_waiting: { ...oldest, submitted_at: window.to } },
    { oldest_waiting: { ...oldest, phone: "private" } },
    { oldest_waiting: { ...oldest, submitted_at: "2025-01-01T19:00:00Z" } },
  ])
    assert(!valid({ groups: [{ ...group, ...change }] }));
  const answered = { ...outcomes, awaiting: 0, submitted: 2 };
  const row = { ...group, outcomes: answered, oldest_waiting: null };
  assert(
    !isRequestReport(
      envelope({ ...report, outcomes: answered, groups: [row] }),
      "listings",
      { ...window, waiting: true },
    ),
  );
  assert(
    isRequestReport(
      envelope({ ...report, outcomes: answered, groups: [], matches: 0 }),
      "listings",
      { ...window, waiting: true },
    ),
  );
  assert(
    isRequestReport(envelope({ ...report, groups: [] }), "listings", {
      ...window,
      after: "p-1",
    }),
  );
});

test("the last visible ID is the only continuation and page sums cannot exceed totals", () => {
  const groups = Array.from({ length: 12 }, (_, n) => ({
    ...group,
    id: "p-" + n,
  }));
  const all = {
    ...outcomes,
    submitted: 39,
    accepted: 13,
    expired: 13,
    awaiting: 13,
  };
  const page = {
    ...report,
    outcomes: all,
    matches: 13,
    groups,
    next_after: "p-11",
  };
  assert(isRequestReport(envelope(page), "listings", window));
  for (const change of [
    { next_after: "p-10" },
    { next_after: null },
    { matches: 12 },
    { groups: [...groups, group] },
    { outcomes: { ...all, expired: 11, accepted: 15 } },
  ])
    assert(
      !isRequestReport(envelope({ ...page, ...change }), "listings", window),
    );
});

test("client selects the scoped report operation, safely encoding offsets and filters", async () => {
  const urls: string[] = [];
  const client = createApiClient({
    origin: "https://example.test",
    fetch: async (url) => {
      urls.push(String(url));
      return Response.json(
        envelope({
          ...report,
          grouping: urls.length === 1 ? "providers" : "listings",
        }),
      );
    },
  });
  await client.requestReport("providers", window);
  await client.requestReport("listings", {
    ...window,
    kind: "property",
    waiting: true,
    after: "p-0",
  });
  const params = new URLSearchParams(window);
  assert.deepEqual(urls, [
    "https://example.test/api/v1/admin/reports/providers?" + params,
    "https://example.test/api/v1/provider/reports/requests?" +
      params +
      "&kind=property&waiting=true&after=p-0",
  ]);
  await assert.rejects(client.requestReport("providers", window), {
    code: "INVALID_RESPONSE",
  });
});

test("report exports keep formula-like display names inert and signed amounts numeric", () => {
  assert.equal(
    csvDocument([
      [" \t=SUM(1,2)", "+cmd", "@name", "-note", '"Lodge"', -100, null],
    ]),
    `"' \t=SUM(1,2)","'+cmd","'@name","'-note","""Lodge""","-100",""\r\n`,
  );
});
