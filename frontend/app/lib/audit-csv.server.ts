import { createHash } from "node:crypto";
import type { components } from "../api/schema";
import { auditFilters, type AuditQuery } from "./audit-page.ts";
import { csvDocument } from "./csv.server.ts";

type Events = components["schemas"]["AuditEvent"][];
export function auditCsv(events: Events) {
  return csvDocument([
    [
      "id",
      "category",
      "action",
      "actor_id",
      "subject_id",
      "created_at",
      "inquiry_status",
    ],
    ...events.map((e) => [
      e.id,
      e.category,
      e.action,
      e.actor_id,
      e.subject_id,
      e.created_at,
      e.inquiry_status,
    ]),
  ]);
}

// A sequence value can commit after a newer one. The upper bound avoids
// shifting the page on insert, and this digest catches changed CSV contents.
// It is a comparison only. Every export requires a fresh authorized read.
export function auditStamp(csv: string) {
  return createHash("sha256").update(csv).digest("base64url");
}
export function auditDownload(query: AuditQuery, events: Events) {
  if (!events.length) return null;
  const params = auditFilters({ ...query, through: events[0].id });
  params.set("stamp", auditStamp(auditCsv(events)));
  return "/admin/audit/export?" + params;
}
