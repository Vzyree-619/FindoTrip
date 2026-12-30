import type { components } from "../schema.d.ts";
import {
  object,
  envelope,
  list,
  count,
  timestamp,
  strings,
  optionalText,
} from "./common.ts";
import { bookingSummary } from "./marketplace.ts";
type Schemas = components["schemas"];
export function isWorkspace(
  v: unknown,
  pageSize?: number,
): v is Schemas["WorkspaceResponse"] {
  return (
    envelope(v) &&
    [
      "favorites",
      "written",
      "received",
      "flagged",
      "invitations",
      "eligible",
    ].every((key) => Array.isArray(v.data[key])) &&
    ["favorites", "eligible", "written"].every((name) => {
      const rows = v.data[name];
      const cursor = v.data["next_" + name];
      const limit = pageSize ?? (name === "favorites" ? 200 : 100);
      return (
        Array.isArray(rows) &&
        rows.length <= limit &&
        (cursor == null ||
          (rows.length === limit &&
            typeof cursor === "string" &&
            cursor.length > 0 &&
            cursor.length <= 100))
      );
    }) &&
    Array.isArray(v.data.favorites) &&
    v.data.favorites.every(
      (item) =>
        object(item) &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.kind === "string" &&
        typeof item.available === "boolean" &&
        (item.city == null || typeof item.city === "string") &&
        (item.image_id == null || typeof item.image_id === "string"),
    ) &&
    Array.isArray(v.data.written) &&
    v.data.written.every(
      (r) =>
        object(r) &&
        typeof r.booking_title === "string" &&
        typeof r.can_edit === "boolean" &&
        typeof r.booking_id === "string" &&
        (!r.can_edit || r.state === "visible") &&
        reviewData(r),
    ) &&
    ["received", "flagged"].every(
      (key) =>
        Array.isArray(v.data[key]) &&
        v.data[key].every((r) => object(r) && reviewData(r)),
    ) &&
    ["eligible", "invitations"].every(
      (key) =>
        Array.isArray(v.data[key]) &&
        v.data[key].every(
          (r) =>
            object(r) &&
            typeof r.title === "string" &&
            typeof r.booking_id === "string" &&
            timestamp(r.service_end) &&
            typeof r.reminder === "boolean",
        ),
    ) &&
    Array.isArray(v.data.trips) &&
    v.data.trips.length <= 3 &&
    v.data.trips.every(
      (trip) => bookingSummary(trip) && trip.status === "confirmed",
    ) &&
    typeof v.data.deletion_requested === "boolean" &&
    typeof v.data.admin === "boolean"
  );
}
function reviewData(v: Record<string, unknown>) {
  return (
    typeof v.id === "string" &&
    (v.booking_id === null || typeof v.booking_id === "string") &&
    typeof v.listing_id === "string" &&
    typeof v.author === "string" &&
    typeof v.body === "string" &&
    typeof v.state === "string" &&
    ["visible", "hidden", "withdrawn"].includes(v.state) &&
    timestamp(v.created_at) &&
    (v.reply == null || typeof v.reply === "string") &&
    ["quality", "communication", "value_score"].every(
      (key) => count(v[key]) && v[key] >= 1 && v[key] <= 5,
    ) &&
    count(v.reports) &&
    Array.isArray(v.report_reasons) &&
    v.report_reasons.every((x) => typeof x === "string") &&
    Array.isArray(v.photo_ids) &&
    v.photo_ids.every((id) => typeof id === "string")
  );
}
export function isReviewPage(v: unknown): v is Schemas["ReviewPageResponse"] {
  return (
    envelope(v) &&
    Array.isArray(v.data.items) &&
    v.data.items.length <= 50 &&
    v.data.items.every(
      (item) =>
        object(item) &&
        typeof item.title === "string" &&
        object(item.review) &&
        typeof item.review.booking_id === "string" &&
        reviewData(item.review),
    ) &&
    (v.data.next_after == null ||
      (v.data.items.length > 0 &&
        typeof v.data.next_after === "string" &&
        v.data.next_after.length > 0 &&
        v.data.next_after.length <= 100))
  );
}
export function isReview(v: unknown): v is Schemas["ReviewResponse"] {
  return envelope(v) && reviewData(v.data);
}
export function isReviewList(v: unknown): v is Schemas["ReviewList"] {
  return list(v) && v.data.every(reviewData);
}
export function isPrivacyExport(v: unknown): v is {
  account: Record<string, unknown>;
  bookings: unknown[];
  favorites: unknown[];
  reviews: unknown[];
  payment_records: unknown[];
} {
  return (
    object(v) &&
    object(v.account) &&
    Array.isArray(v.bookings) &&
    Array.isArray(v.favorites) &&
    Array.isArray(v.reviews) &&
    Array.isArray(v.payment_records)
  );
}
export function isConversations(
  v: unknown,
): v is Schemas["ConversationsResponse"] {
  return (
    list(v) &&
    v.data.every(
      (row) =>
        typeof row.id === "string" &&
        typeof row.title === "string" &&
        typeof row.unread === "number" &&
        typeof row.archived === "boolean",
    )
  );
}
function chatMessage(v: Record<string, unknown>) {
  return (
    typeof v.id === "string" &&
    typeof v.mine === "boolean" &&
    (v.body === null || typeof v.body === "string") &&
    timestamp(v.created_at)
  );
}
export function isMessages(v: unknown): v is Schemas["MessagesResponse"] {
  return (
    object(v) &&
    typeof v.messaging_blocked === "boolean" &&
    list(v) &&
    v.data.every(chatMessage)
  );
}
export function isChatCommand(v: unknown): v is Schemas["MessageResponse"] {
  return (
    object(v) &&
    typeof v.request_id === "string" &&
    (v.data === null || (object(v.data) && chatMessage(v.data)))
  );
}
export function isPresence(v: unknown): v is Schemas["PresenceResponse"] {
  return (
    envelope(v) &&
    typeof v.data.online === "boolean" &&
    typeof v.data.typing === "boolean"
  );
}
function visitorThread(v: Record<string, unknown>) {
  return (
    typeof v.id === "string" &&
    typeof v.expires_at === "string" &&
    Array.isArray(v.messages)
  );
}
export function isVisitorInbox(v: unknown): v is Schemas["VisitorInbox"] {
  return list(v) && v.data.every(visitorThread);
}
export function isVisitorThread(v: unknown): v is Schemas["VisitorResponse"] {
  return envelope(v) && visitorThread(v.data);
}
function ticketSummary(v: Record<string, unknown>) {
  return (
    timestamp(v.updated_at) &&
    strings(v, ["id", "subject", "category", "priority", "state"]) &&
    optionalText(v.booking_id) &&
    (v.satisfaction == null ||
      (count(v.satisfaction) && v.satisfaction >= 1 && v.satisfaction <= 5))
  );
}
function ticketData(v: Record<string, unknown>) {
  return (
    object(v.ticket) &&
    ticketSummary(v.ticket) &&
    optionalText(v.resolution) &&
    Array.isArray(v.messages) &&
    v.messages.every(
      (m) =>
        object(m) &&
        typeof m.body === "string" &&
        typeof m.staff === "boolean" &&
        timestamp(m.created_at) &&
        optionalText(m.attachment_id),
    ) &&
    Array.isArray(v.documents) &&
    v.documents.every(
      (d) =>
        object(d) &&
        strings(d, ["id", "prompt", "state"]) &&
        optionalText(d.file_id) &&
        optionalText(d.review_reason),
    ) &&
    (v.approval == null ||
      (object(v.approval) &&
        strings(v.approval, ["id", "label", "kind", "status"]) &&
        (v.approval.revision == null || count(v.approval.revision))))
  );
}
export function isTicketList(v: unknown): v is Schemas["TicketSummaries"] {
  return list(v) && v.data.every(ticketSummary);
}
export function isTicket(v: unknown): v is Schemas["TicketResponse"] {
  return envelope(v) && ticketData(v.data);
}
export function isStaffTicket(v: unknown): v is Schemas["StaffTicketResponse"] {
  if (!envelope(v)) return false;
  const d = v.data;
  return (
    object(d.detail) &&
    ticketData(d.detail) &&
    strings(d, ["requester_id", "first_response_status"]) &&
    optionalText(d.assignee_id) &&
    (d.sla_policy_version == null || count(d.sla_policy_version)) &&
    [d.first_response_due_at, d.first_staff_response_at].every(
      (value) => value == null || timestamp(value),
    ) &&
    (d.sla_escalation == null ||
      (object(d.sla_escalation) &&
        count(d.sla_escalation.rule_version) &&
        timestamp(d.sla_escalation.executed_at))) &&
    Array.isArray(d.notes) &&
    d.notes.every(
      (n) =>
        object(n) &&
        strings(n, ["author_id", "body"]) &&
        timestamp(n.created_at),
    ) &&
    Array.isArray(d.events) &&
    d.events.every(
      (e) =>
        object(e) &&
        strings(e, ["actor_id", "action"]) &&
        timestamp(e.created_at) &&
        optionalText(e.detail),
    )
  );
}
export function isTemplates(v: unknown): v is Schemas["TemplatesResponse"] {
  return (
    list(v) &&
    v.data.every(
      (t) =>
        typeof t.id === "string" &&
        typeof t.name === "string" &&
        typeof t.body === "string" &&
        typeof t.active === "boolean",
    )
  );
}
export function isAnnouncementInbox(v: unknown): v is Schemas["InboxResponse"] {
  return (
    envelope(v) &&
    typeof v.data.opted_in === "boolean" &&
    typeof v.data.unread === "number" &&
    Array.isArray(v.data.items) &&
    v.data.items.every(
      (row) =>
        object(row) &&
        ["id", "subject", "body", "delivered_at"].every(
          (k) => typeof row[k] === "string",
        ),
    )
  );
}
function broadcastData(v: Record<string, unknown>) {
  return (
    ["id", "subject", "body", "status", "audience", "scheduled_at"].every(
      (k) => typeof v[k] === "string",
    ) &&
    typeof v.recipients === "number" &&
    typeof v.reads === "number"
  );
}
export function isBroadcast(v: unknown): v is Schemas["BroadcastResponse"] {
  return envelope(v) && broadcastData(v.data);
}
export function isBroadcasts(v: unknown): v is Schemas["BroadcastsResponse"] {
  return list(v) && v.data.every(broadcastData);
}
