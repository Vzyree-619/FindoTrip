import assert from "node:assert/strict";
import { test } from "node:test";
import { createApiClient } from "../../packages/api-client/src/index.ts";
import {
  auditId,
  isAdminAudit,
} from "../../packages/api-client/src/validation/audit.ts";
import {
  auditCsv,
  auditStamp,
  auditDownload,
} from "../app/lib/audit-csv.server.ts";
import {
  auditFilters,
  auditLink,
  readAuditQuery,
} from "../app/lib/audit-page.ts";

const stamp = "2026-12-01T19:00:00.002Z";
const event = {
  actor_id: "admin-a",
  actor_display_name: "Staff",
  id: "9007199254740995",
  subject_id: "chat-report:32",
  action: "chat_report_escalated",
  category: "moderation",
  created_at: stamp,
  inquiry_status: null,
};
const groups = [
  {
    category: "moderation",
    actions: ["chat_report_escalated", "review_hidden"],
  },
  { category: "inquiry", actions: ["inquiry_triaged"] },
];
const page = { as_of: stamp, events: [event], groups, next_before: null };
const wrap = (data: unknown) => ({ request_id: "test", data });
test("audit filters preserve exact scope, times, precision and page boundaries", () => {
  const query = readAuditQuery(
    new URLSearchParams(
      "actor=admin-a&category=moderation&subject=chat-report%3A32&action=chat_report_escalated&from=2026-12-02&to=2026-12-03&before=9223372036854775807",
    ),
  );
  assert.equal(query.error, undefined);
  const api = auditFilters(query, true);
  assert.equal(api.get("actor"), "admin-a");
  assert.equal(api.get("before"), "9223372036854775807");
  assert.equal(api.get("subject"), "chat-report:32");
  assert.equal(api.get("from"), "2026-12-02T00:00:00+05:00");
  assert.equal(api.get("to"), "2026-12-03T00:00:00+05:00");
  const next = new URL(
    auditLink(query.fields, {}, event.id),
    "https://example.test",
  );
  assert.equal(next.searchParams.get("before"), event.id);
  assert.equal(next.searchParams.get("to"), "2026-12-03");
  const recent = new URL(
    auditLink(query.fields, { actor: "system" }),
    "https://example.test",
  );
  assert.equal(recent.searchParams.has("before"), false);
  assert.equal(recent.searchParams.get("actor"), "system");
  assert.equal(
    auditFilters(
      readAuditQuery(new URLSearchParams("to=&from=&actor=")),
      true,
    ).toString(),
    "",
  );
  assert.equal(auditId("9223372036854775807"), true);
  for (const invalid of [
    "9223372036854775808",
    "1.1",
    "01",
    "0",
    "-1",
    "1e9",
    "",
  ])
    assert.equal(auditId(invalid), false);
});

test("a malformed link never silently broadens the rows in an export", () => {
  for (const q of [
    "actor=staff&actor=",
    "subject=me&subject=you",
    "category=x&category=y",
    "action=test%0Areport",
    "before=0",
    "before=%2B1",
    "actor=bad/path",
    "through=bad",
    "from=2026-10-01",
    "from=2026-01-01&to=2026-04-05",
    "from=2026-02-29&to=2026-03-04",
    "stamp=x",
    "through=1&stamp=xx",
    "all=1",
  ]) {
    assert.ok(readAuditQuery(new URLSearchParams(q), true).error, q);
  }
  assert.ok(readAuditQuery(new URLSearchParams("through=12")).error);
});

test("an audit CSV link locks the first ID and detects changes across the whole displayed page", () => {
  const query = readAuditQuery(
    new URLSearchParams("category=moderation&before=9223372036854775807"),
  );
  const rows = [event, { ...event, id: "7", subject_id: " =SAMPLE()" }];
  const csv = auditCsv(rows);
  assert.match(csv, /"' =SAMPLE\(\)"/);
  assert.doesNotMatch(csv, /Staff/);
  assert.equal(auditDownload(query, []), null);
  const download = new URL(auditDownload(query, rows)!, "https://example.test");
  const parsed = readAuditQuery(download.searchParams, true);
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.before, "9223372036854775807");
  assert.equal(parsed.through, event.id);
  assert.equal(parsed.stamp, auditStamp(csv));
  assert.equal(auditFilters(parsed, true).has("stamp"), false);
  assert.notEqual(auditStamp(auditCsv([event])), parsed.stamp);
  assert.notEqual(
    auditStamp(auditCsv([event, { ...rows[1], actor_id: "other" }])),
    parsed.stamp,
  );
  assert.notEqual(auditStamp(auditCsv([...rows].reverse())), parsed.stamp);
});

test("general history rejects unexpected details, unsafe actor links, out-of-scope rows and inconsistent cursors", async () => {
  assert.ok(isAdminAudit(wrap(page)));
  for (const update of [
    { detail: "private note" },
    { email: "guest@example.test" },
    { actor_id: "../../name" },
    { actor_id: null },
    { category: "account" },
    { id: "00" },
    { action: "other" },
    { inquiry_status: "closed" },
    { created_at: "today" },
    { actor_display_name: 42 },
  ])
    assert.ok(
      !isAdminAudit(wrap({ ...page, events: [{ ...event, ...update }] })),
    );
  for (const change of [
    { groups: [] },
    { as_of: "yesterday" },
    { groups: [groups[0], groups[0]] },
    { events: [event, event] },
    { next_before: "42" },
    { events: [{ ...event, id: "1" }, event] },
    { detail: "unexpected" },
  ])
    assert.ok(!isAdminAudit(wrap({ ...page, ...change })));
  const events = Array.from({ length: 50 }, (_, index) => ({
    ...event,
    id: (BigInt(event.id) - BigInt(index)).toString(),
  }));
  assert.ok(
    isAdminAudit(wrap({ ...page, events, next_before: events.at(-1)?.id })),
  );
  assert.ok(!isAdminAudit(wrap({ ...page, events, next_before: "1" })));
  assert.ok(
    !isAdminAudit(
      wrap({ ...page, events: [...events, { ...event, id: "1" }] }),
    ),
  );
  assert.ok(
    isAdminAudit(
      wrap({
        ...page,
        events: [{ ...event, actor_id: null, actor_display_name: null }],
      }),
      "actor=system",
    ),
  );
  const client = createApiClient({
    origin: "https://api.example.test",
    async fetch() {
      return Response.json(wrap(page));
    },
  });
  assert.equal(
    (await client.adminAudit("actor=admin-a&through=" + event.id)).data
      .events[0].id,
    event.id,
  );
  for (const query of [
    "actor=system",
    "actor=admin-b",
    "category=inquiry",
    "action=review_hidden",
    "before=" + event.id,
    "through=123",
    "subject=other",
  ]) {
    await assert.rejects(client.adminAudit(query));
  }
});

test("an audit period includes the first instant and excludes its end at database precision", () => {
  const from = "2026-12-02T00:00:00.002010+05:00";
  const to = "2026-12-02T00:00:00.002020+05:00";
  const query = new URLSearchParams({ from, to }).toString();
  const response = (microseconds: string) =>
    wrap({
      ...page,
      events: [
        { ...event, created_at: "2026-12-01T19:00:00." + microseconds + "Z" },
      ],
    });
  assert.ok(isAdminAudit(response("002010"), query));
  assert.ok(isAdminAudit(response("002019"), query));
  assert.ok(!isAdminAudit(response("002009"), query));
  assert.ok(!isAdminAudit(response("002020"), query));
  const invalid: Record<string, string>[] = [
    { from },
    { to },
    { from: to, to: from },
    { from: "2026-01-01T00:00:00Z", to },
  ];
  for (const args of invalid) {
    assert.ok(
      !isAdminAudit(
        wrap({ ...page, events: [] }),
        new URLSearchParams(args).toString(),
      ),
    );
  }
});
