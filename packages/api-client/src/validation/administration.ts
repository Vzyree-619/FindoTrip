import type { components } from "../schema.d.ts";
import {
  object,
  envelope,
  list,
  count,
  timestamp,
  minor,
  counts,
} from "./common.ts";
import { bookingSummary, isBookings } from "./marketplace.ts";
type Schemas = components["schemas"];
function accountData(v: Record<string, unknown>) {
  return (
    ["id", "display_name", "email", "status", "created_at"].every(
      (k) => typeof v[k] === "string",
    ) &&
    timestamp(v.created_at) &&
    typeof v.is_admin === "boolean" &&
    typeof v.email_verified === "boolean"
  );
}
export function isAdminAccounts(
  v: unknown,
): v is Schemas["AdminAccountsResponse"] {
  return list(v) && v.data.every(accountData);
}
export function isAdminAccount(
  v: unknown,
): v is Schemas["AdminAccountResponse"] {
  return (
    envelope(v) &&
    object(v.data.account) &&
    accountData(v.data.account) &&
    typeof v.data.caller_id === "string" &&
    Array.isArray(v.data.audit) &&
    Array.isArray(v.data.enrollments)
  );
}
export function isAdminBookings(
  v: unknown,
): v is Schemas["AdminBookingsResponse"] {
  return isBookings(v);
}
export function isAdminOverview(
  v: unknown,
  window: number,
): v is Schemas["AdminOverviewResponse"] {
  if (!envelope(v)) return false;
  const { as_of, days, queues, recent } = v.data;
  if (
    !timestamp(as_of) ||
    !object(queues) ||
    ![
      "submitted_providers",
      "submitted_listings",
      "open_tickets",
      "new_inquiries",
      "pending_reviews",
    ].every((key) => count(queues[key])) ||
    !Array.isArray(recent) ||
    recent.length > 5 ||
    !recent.every(bookingSummary) ||
    !Array.isArray(days) ||
    days.length !== window
  )
    return false;
  return days.every((day, i) => {
    if (
      !object(day) ||
      typeof day.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day.date)
    )
      return false;
    const time = Date.parse(day.date + "T00:00:00Z");
    const { holds, submitted, confirmed, properties, vehicles, tours } = day;
    return (
      Number.isFinite(time) &&
      new Date(time).toISOString().startsWith(day.date) &&
      (i === 0 ||
        time - Date.parse(days[i - 1].date + "T00:00:00Z") === 86400000) &&
      count(holds) &&
      count(submitted) &&
      count(confirmed) &&
      count(properties) &&
      count(vehicles) &&
      count(tours) &&
      submitted <= holds &&
      confirmed <= holds &&
      holds === properties + vehicles + tours
    );
  });
}
export function isAdminAudit(v: unknown): v is Schemas["AuditResponse"] {
  return (
    envelope(v) &&
    (v.data.next_before == null || typeof v.data.next_before === "string") &&
    Array.isArray(v.data.events) &&
    v.data.events.every(
      (event) =>
        object(event) &&
        ["id", "subject_id", "action", "category", "created_at"].every(
          (key) => typeof event[key] === "string",
        ) &&
        timestamp(event.created_at) &&
        (event.actor_id == null || typeof event.actor_id === "string"),
    )
  );
}
export function isDiagnostic(v: unknown): v is Schemas["DiagnosticResponse"] {
  return (
    envelope(v) &&
    typeof v.data.request_id === "string" &&
    typeof v.data.method === "string" &&
    (v.data.route == null || typeof v.data.route === "string") &&
    Number.isInteger(v.data.status) &&
    Number.isInteger(v.data.elapsed_ms) &&
    timestamp(v.data.observed_at)
  );
}
export function isAdminOperations(
  v: unknown,
): v is Schemas["OperationsResponse"] {
  return (
    envelope(v) &&
    timestamp(v.data.as_of) &&
    counts(v.data, [
      "booking_notifications_due",
      "booking_notifications_retrying",
      "booking_notifications_scheduled",
      "announcements_due",
      "announcements_scheduled",
      "mail_accepted_last_day",
      "mail_due",
      "mail_expired_last_day",
      "mail_failed_last_day",
      "mail_pending",
      "mail_rejected_last_day",
      "mail_retrying",
    ]) &&
    typeof v.data.mail_delivery_configured === "boolean" &&
    (v.data.next_announcement_at == null ||
      timestamp(v.data.next_announcement_at)) &&
    (v.data.oldest_booking_notification_due_at == null ||
      timestamp(v.data.oldest_booking_notification_due_at)) &&
    Array.isArray(v.data.jobs) &&
    v.data.jobs.every(
      (job) =>
        object(job) &&
        typeof job.job === "string" &&
        (job.outcome == null ||
          (typeof job.outcome === "string" &&
            ["ok", "error", "timeout"].includes(job.outcome))) &&
        (job.last_finished_at == null || timestamp(job.last_finished_at)) &&
        (job.last_succeeded_at == null || timestamp(job.last_succeeded_at)) &&
        typeof job.stale === "boolean",
    )
  );
}
export function isAdminReport(v: unknown): v is Schemas["ReportResponse"] {
  if (!envelope(v)) return false;
  const d = v.data;
  const history = d.historical_utilization;
  const utilization = [
    "room_nights_capacity",
    "room_nights_booked",
    "shared_seats_capacity",
    "shared_seats_booked",
  ];
  return (
    ["from", "to", "as_of", "historical_capacity_since"].every((key) =>
      timestamp(d[key]),
    ) &&
    typeof d.currency === "string" &&
    minor(d.gross_confirmed_minor) &&
    Array.isArray(d.payments) &&
    d.payments.every(
      (p) =>
        object(p) &&
        typeof p.method === "string" &&
        minor(p.collected_minor) &&
        minor(p.refunded_minor) &&
        minor(p.net_minor) &&
        count(p.undated_refunds),
    ) &&
    counts(d.bookings, [
      "holds_created",
      "submitted",
      "confirmed",
      "cancelled",
      "confirmed_after_submission",
      "cancelled_after_confirmation",
    ]) &&
    object(d.provider_response) &&
    counts(d.provider_response, ["submitted", "responded"]) &&
    (d.provider_response.mean_response_seconds == null ||
      count(d.provider_response.mean_response_seconds)) &&
    counts(d.utilization, utilization) &&
    (history == null ||
      (object(history) &&
        timestamp(history.from) &&
        timestamp(history.to) &&
        counts(history.totals, utilization) &&
        counts(history.outcomes, [
          "room_nights_completed",
          "room_nights_no_show",
          "shared_seats_completed",
          "shared_seats_no_show",
        ]))) &&
    object(d.support) &&
    counts(d.support, [
      "opened",
      "replied",
      "reply_target_hours",
      "within_target",
      "missed_target",
      "awaiting_deadline",
    ]) &&
    (d.support.mean_first_reply_seconds == null ||
      count(d.support.mean_first_reply_seconds)) &&
    Array.isArray(d.support_sla) &&
    d.support_sla.every(
      (row) =>
        object(row) &&
        (row.policy_version == null || count(row.policy_version)) &&
        counts(row, [
          "awaiting",
          "late",
          "met",
          "opened",
          "overdue",
          "resolved_without_reply",
        ]),
    )
  );
}
export function isPlatformSettings(
  v: unknown,
): v is Schemas["PlatformSettingsResponse"] {
  return (
    envelope(v) &&
    [
      "booking_holds_paused",
      "registration_paused",
      "listing_submissions_paused",
      "inquiry_alerts_paused",
    ].every((key) => typeof v.data[key] === "boolean") &&
    counts(v.data, [
      "revision",
      "active_session_limit",
      "booking_hold_minutes",
    ]) &&
    object(v.data.integrations) &&
    [
      "stripe_test_checkout_configured",
      "email_delivery_configured",
      "media_object_storage_configured",
      "inquiry_alerts_configured",
    ].every(
      (key) =>
        typeof (v.data.integrations as Record<string, unknown>)[key] ===
        "boolean",
    ) &&
    Array.isArray(v.data.email_templates) &&
    v.data.email_templates.every(
      (item) =>
        object(item) &&
        (item.kind === "verify" || item.kind === "reset") &&
        typeof item.subject === "string" &&
        typeof item.introduction === "string" &&
        count(item.revision),
    ) &&
    Array.isArray(v.data.history) &&
    v.data.history.every(
      (event) =>
        object(event) &&
        (event.actor_id === null ||
          event.actor_id === undefined ||
          typeof event.actor_id === "string") &&
        typeof event.action === "string" &&
        typeof event.reason === "string" &&
        timestamp(event.created_at),
    )
  );
}
