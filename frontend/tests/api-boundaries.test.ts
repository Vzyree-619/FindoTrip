import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calendarDate,
  timestamp,
} from "../../packages/api-client/src/validation/common.ts";
import {
  isAdminReport,
  isAdminOperations,
  isPlatformSettings,
} from "../../packages/api-client/src/validation/administration.ts";
import {
  isAvailability,
  isResources,
  isAvailableSearch,
  isStatement,
  isPayment,
  isBooking,
} from "../../packages/api-client/src/validation/marketplace.ts";
import {
  isStaffTicket,
  isTicket,
  isWorkspace,
  isReviewPage,
} from "../../packages/api-client/src/validation/workspace.ts";

const instant = "2026-12-29T09:00:00+05:00";
const later = "2026-12-30T11:00:00+05:00";
const envelope = (data: unknown) => ({ data, request_id: "example" });
const zeroes = (fields: string) =>
  Object.fromEntries(fields.split(" ").map((key) => [key, 0]));

test("the client rejects normalized dates and timestamps without a timezone", () => {
  assert.ok(calendarDate("2028-02-29"));
  assert.ok(timestamp(instant));
  assert.ok(timestamp("2026-12-29T09:01:10.123456789Z"));
  for (const value of [
    null,
    1,
    "2028-02-29",
    "2026-12-29T09:00:00",
    "2026-12-29T24:00:00Z",
    "2026-02-29T09:01:00Z",
    "2026-12-29T09:62:00+00:00",
    "2026-12-29T09:00:00+24:00",
  ]) {
    assert.equal(timestamp(value), false);
  }
});

test("operation counters, job outcomes and deadlines cannot silently disappear", () => {
  const operations = {
    ...zeroes(
      "booking_notifications_due booking_notifications_retrying booking_notifications_scheduled announcements_due announcements_scheduled mail_accepted_last_day mail_due mail_expired_last_day mail_failed_last_day mail_pending mail_rejected_last_day mail_retrying",
    ),
    as_of: instant,
    mail_delivery_configured: false,
    jobs: [{ job: "maintenance", stale: true, outcome: null }],
  };
  assert.ok(isAdminOperations(envelope(operations)));
  for (const change of [
    { mail_due: -1 },
    { mail_retrying: undefined },
    { next_announcement_at: "soon" },
    { jobs: [{ job: "maintenance", stale: false, outcome: ["ok"] }] },
    {
      jobs: [
        { job: "maintenance", stale: false, last_succeeded_at: "yesterday" },
      ],
    },
  ])
    assert.ok(!isAdminOperations(envelope({ ...operations, ...change })));
});

test("a report with no historic interval remains distinct from a corrupt history, SLA or payment line", () => {
  const capacity = zeroes(
    "room_nights_capacity room_nights_booked shared_seats_capacity shared_seats_booked",
  );
  const payment = {
    method: "offline",
    collected_minor: "10201",
    refunded_minor: "200",
    net_minor: "10001",
    undated_refunds: 0,
  };
  const history = {
    from: instant,
    to: later,
    totals: capacity,
    outcomes: zeroes(
      "room_nights_completed room_nights_no_show shared_seats_completed shared_seats_no_show",
    ),
  };
  const report = {
    from: instant,
    to: later,
    as_of: later,
    historical_capacity_since: instant,
    currency: "PKR",
    gross_confirmed_minor: "9007199254740993",
    payments: [payment],
    bookings: zeroes(
      "holds_created submitted confirmed cancelled confirmed_after_submission cancelled_after_confirmation",
    ),
    provider_response: {
      submitted: 0,
      responded: 0,
      mean_response_seconds: null,
    },
    utilization: capacity,
    historical_utilization: history,
    support: zeroes(
      "opened replied reply_target_hours within_target missed_target awaiting_deadline",
    ),
    support_sla: [
      {
        policy_version: 2,
        ...zeroes("awaiting late met opened overdue resolved_without_reply"),
      },
    ],
  };
  assert.ok(isAdminReport(envelope(report)));
  assert.ok(
    isAdminReport(envelope({ ...report, historical_utilization: null })),
  );
  for (const change of [
    { gross_confirmed_minor: 700 },
    { historical_capacity_since: undefined },
    { historical_utilization: { ...history, outcomes: {} } },
    { support_sla: undefined },
    { support_sla: [{ ...report.support_sla[0], overdue: -1 }] },
    { payments: [{ ...payment, net_minor: "100.01" }] },
    { payments: [{ ...payment, undated_refunds: 1.5 }] },
  ])
    assert.ok(!isAdminReport(envelope({ ...report, ...change })));
});

test("settings require typed switches, redacted integration flags and timestamped history", () => {
  const integrations = {
    stripe_test_checkout_configured: false,
    email_delivery_configured: false,
    media_object_storage_configured: false,
    inquiry_alerts_configured: false,
  };
  const settings = {
    booking_holds_paused: false,
    registration_paused: false,
    listing_submissions_paused: true,
    inquiry_alerts_paused: true,
    revision: 5,
    active_session_limit: 10,
    booking_hold_minutes: 15,
    integrations,
    email_templates: [
      {
        revision: 2,
        kind: "verify",
        subject: "Your account",
        introduction: "Welcome",
      },
    ],
    history: [
      {
        reason: "Maintenance",
        created_at: instant,
        action: "registration_paused",
        actor_id: null,
      },
    ],
  };
  assert.ok(isPlatformSettings(envelope(settings)));
  for (const change of [
    { revision: "5" },
    { registration_paused: 1 },
    { integrations: { ...integrations, inquiry_alerts_configured: "yes" } },
    { email_templates: [{ ...settings.email_templates[0], kind: "other" }] },
    {
      history: [{ ...settings.history[0], created_at: "2026-02-30T00:00:00Z" }],
    },
  ])
    assert.ok(!isPlatformSettings(envelope({ ...settings, ...change })));
});

const line = {
  date: "2026-12-29",
  resource_id: "room",
  quantity: 1,
  base_minor: "11200",
  multiplier_bps: 10000,
  discount_bps: 0,
  tax_bps: 0,
  multiplied_minor: "11200",
  tax_basis_minor: "11200",
  fee_minor: "0",
  tax_minor: "0",
  discount_minor: "0",
  total_minor: "11200",
};
const offer = {
  listing_id: "listing",
  resource_id: "room",
  listing_revision: 1,
  configuration_version: 2,
  available_units: 3,
  quantity: 1,
  start: "2026-12-29",
  end: "2026-12-30",
  timezone: "Asia/Karachi",
  currency: "PKR",
  lines: [line],
  state: "available",
  total_minor: "11200",
};

test("date search keeps price lines, resource units and listing identities consistent", () => {
  const row = { listing_id: "listing", unit: "room", availability: offer };
  assert.ok(isAvailableSearch(envelope([row])));
  for (const change of [
    { unit: "bed" },
    { listing_id: "other" },
    { availability: { ...offer, state: "sold_out", total_minor: null } },
  ])
    assert.ok(!isAvailableSearch(envelope([{ ...row, ...change }])));
  for (const change of [
    { start: "2026-02-29" },
    { total_minor: null },
    { quantity: 0 },
    { end: offer.start },
    { lines: [{ ...line, tax_minor: 0 }] },
    { lines: [{ ...line, date: "not available" }] },
    { lines: [{ ...line, tax_basis_minor: undefined }] },
  ])
    assert.ok(!isAvailability(envelope({ ...offer, ...change })));
  const room = { id: "room", kind: "room", unit: "room", label: "Suite" };
  const tour = {
    ...room,
    id: "a",
    kind: "departure",
    unit: "group",
    start: instant,
    end: later,
  };
  const options = {
    version: 1,
    timezone: "Asia/Karachi",
    min_stay: 1,
    max_stay: 4,
    resources: [room],
  };
  assert.ok(isResources(envelope(options)));
  assert.ok(
    isResources(
      envelope({
        ...options,
        resources: [tour],
        min_stay: null,
        max_stay: null,
      }),
    ),
  );
  for (const change of [
    { max_stay: 0 },
    { max_stay: 91 },
    { resources: [{ ...room, unit: "seat" }] },
    { resources: [{ ...tour, end: instant }] },
    { resources: [{ ...tour, unit: "vehicle" }] },
  ])
    assert.ok(!isResources(envelope({ ...options, ...change })));
});

test("a booking cannot render as a voucher with a partial snapshot, party or history", () => {
  const booking = {
    id: "a",
    title: "Suite",
    status: "confirmed",
    payment_state: "unpaid",
    hold_expires_at: instant,
    created_at: instant,
    service_start: instant,
    service_end: later,
    details: { kind: "property", guest_name: "Example", guests: 2 },
    policy: { free_before_hours: 24, listing_terms: "" },
    actions: [],
    history: [{ created_at: instant, status: "confirmed" }],
    snapshot: offer,
  };
  assert.ok(isBooking(envelope(booking)));
  for (const change of [
    { details: { kind: "property" } },
    { snapshot: { ...offer, total_minor: null } },
    { history: [{ created_at: "now", status: "confirmed" }] },
    { refund: { status: "draft", entitlement_minor: 0 } },
  ])
    assert.ok(!isBooking(envelope({ ...booking, ...change })));
});

test("finance amounts remain strings from account totals down to each payout and refund", () => {
  const transfer = {
    provider_id: "p",
    id: "t",
    amount_minor: "12500",
    debit: "d",
    credit: "c",
  };
  const statement = {
    admin: true,
    currency: "PKR",
    available_minor: "-500",
    reserved_minor: "0",
    can_request_payout: false,
    transfers: [transfer],
    payouts: [],
    disputes: [],
  };
  assert.ok(isStatement(envelope(statement)));
  assert.ok(
    !isStatement(
      envelope({
        ...statement,
        transfers: [{ ...transfer, amount_minor: "12.5" }],
      }),
    ),
  );
  assert.ok(
    !isStatement(
      envelope({ ...statement, payouts: [{ id: "p", amount_minor: "0" }] }),
    ),
  );
  const payment = {
    admin: true,
    may_pay: false,
    card_available: false,
    payment: null,
    refunds: [{ id: "r", amount_minor: "50", state: "review" }],
  };
  assert.ok(isPayment(envelope(payment)));
  assert.ok(
    !isPayment(envelope({ ...payment, payment: { method: "offline" } })),
  );
  assert.ok(
    !isPayment(
      envelope({
        ...payment,
        refunds: [{ id: "r", amount_minor: 50, state: "review" }],
      }),
    ),
  );
});

test("public ticket fields and private history are checked before formatting", () => {
  const detail = {
    ticket: {
      id: "t",
      subject: "Fixture",
      category: "booking",
      priority: "high",
      state: "open",
      updated_at: instant,
    },
    messages: [{ body: "Text", staff: false, created_at: instant }],
    documents: [],
  };
  const staff = {
    detail,
    requester_id: "a",
    notes: [],
    events: [{ actor_id: "a", action: "opened", created_at: instant }],
    first_response_status: "pending",
    first_response_due_at: later,
  };
  assert.ok(isTicket(envelope(detail)));
  assert.ok(isStaffTicket(envelope(staff)));
  assert.ok(!isTicket(envelope({ ...detail, documents: undefined })));
  assert.ok(
    !isTicket(
      envelope({
        ...detail,
        messages: [{ ...detail.messages[0], created_at: "" }],
      }),
    ),
  );
  for (const change of [
    { events: [null] },
    { notes: [{}] },
    { requester_id: undefined },
    { first_response_due_at: "invalid" },
    { sla_escalation: { rule_version: 1 } },
  ])
    assert.ok(!isStaffTicket(envelope({ ...staff, ...change })));
});

test("a review queue requires a booking key and a bounded continuation, trips require confirmed bookings", () => {
  const review = {
    id: "public",
    listing_id: "listing",
    booking_id: "private",
    author: "Guest",
    quality: 5,
    communication: 3,
    value_score: 4,
    body: "A review",
    state: "visible",
    reports: 0,
    report_reasons: [],
    created_at: instant,
    photo_ids: [],
  };
  const page = { items: [{ title: "Trip", review }], next_after: "cursor" };
  assert.ok(isReviewPage(envelope(page)));
  for (const change of [
    { booking_id: null },
    { value_score: 0 },
    { reports: -1 },
    { photo_ids: [{}] },
    { created_at: "" },
  ])
    assert.ok(
      !isReviewPage(
        envelope({
          ...page,
          items: [{ title: "Trip", review: { ...review, ...change } }],
        }),
      ),
    );
  assert.ok(!isReviewPage(envelope({ ...page, next_after: "x".repeat(101) })));
  assert.ok(!isReviewPage(envelope({ ...page, items: [] })));
  const trip = {
    id: "x",
    title: "Stay",
    kind: "property",
    status: "confirmed",
    service_start: instant,
    service_end: later,
  };
  const workspace = {
    favorites: [],
    written: [],
    received: [],
    flagged: [],
    invitations: [],
    eligible: [],
    trips: [trip],
    deletion_requested: false,
    admin: false,
  };
  assert.ok(isWorkspace(envelope(workspace)));
  assert.ok(
    !isWorkspace(
      envelope({ ...workspace, trips: [{ ...trip, status: "held" }] }),
    ),
  );
  assert.ok(
    !isWorkspace(envelope({ ...workspace, trips: [trip, trip, trip, trip] })),
  );
});
