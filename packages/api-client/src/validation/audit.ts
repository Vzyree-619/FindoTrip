import type { components } from "../schema.d.ts";
import {
  envelope,
  object,
  optionalText,
  resourceId,
  timestamp,
} from "./common.ts";

type Schemas = components["schemas"];

export function auditId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[1-9]\d{0,18}$/.test(value) &&
    BigInt(value) <= 9223372036854775807n
  );
}

function only(row: Record<string, unknown>, fields: string[]) {
  return Object.keys(row).every((name) => fields.includes(name));
}

// PostgreSQL keeps microseconds. Date.parse truncates them to milliseconds,
// so the last three digits matter at the exclusive upper boundary.
function micros(value: string) {
  const fraction = value.match(/[.](\d+)/)?.[1] ?? "";
  return (
    BigInt(Date.parse(value)) * 1000n +
    BigInt(fraction.padEnd(6, "0").slice(3, 6))
  );
}

// Decisions must be from a known group, in strictly descending sequence.
// The general activity feed must never carry detail, notes or account email.
export function isAdminAudit(
  value: unknown,
  query = "",
): value is Schemas["AuditResponse"] {
  if (!envelope(value)) return false;
  const page = value.data;
  if (
    !only(page, ["groups", "events", "as_of", "next_before"]) ||
    !timestamp(page.as_of) ||
    !Array.isArray(page.groups) ||
    !page.groups.length ||
    !Array.isArray(page.events) ||
    page.events.length > 50
  )
    return false;
  const actions = new Map<string, string>();
  const categories = new Set<string>();
  for (const g of page.groups) {
    if (
      !object(g) ||
      !only(g, ["category", "actions"]) ||
      !resourceId(g.category) ||
      categories.has(g.category) ||
      !Array.isArray(g.actions) ||
      !g.actions.length
    )
      return false;
    categories.add(g.category);
    for (const action of g.actions) {
      if (!resourceId(action) || actions.has(action)) return false;
      actions.set(action, g.category);
    }
  }
  const params = new URLSearchParams(query);
  const from = params.get("from");
  const to = params.get("to");
  let bounds: [bigint, bigint] | undefined;
  if (from != null || to != null) {
    if (!timestamp(from) || !timestamp(to)) return false;
    bounds = [micros(from), micros(to)];
    const span = bounds[1] - bounds[0];
    if (span <= 0n || span > 93n * 86_400_000_000n) return false;
  }
  const category = params.get("category");
  const action = params.get("action");
  const actor = params.get("actor");
  const subject = params.get("subject")?.trim();
  const through = params.get("through");
  let previous = params.get("before");
  if (
    (previous != null && !auditId(previous)) ||
    (through != null && !auditId(through)) ||
    (category != null && !categories.has(category)) ||
    (action != null &&
      (!actions.has(action) ||
        (category != null && category !== actions.get(action))))
  )
    return false;
  for (const row of page.events) {
    if (
      !object(row) ||
      !only(row, [
        "id",
        "category",
        "action",
        "subject_id",
        "actor_id",
        "actor_display_name",
        "created_at",
        "inquiry_status",
      ]) ||
      !auditId(row.id) ||
      (previous != null && BigInt(row.id) >= BigInt(previous)) ||
      (through != null && BigInt(row.id) > BigInt(through)) ||
      typeof row.action !== "string" ||
      !actions.has(row.action) ||
      actions.get(row.action) !== row.category ||
      typeof row.subject_id !== "string" ||
      !row.subject_id ||
      !timestamp(row.created_at) ||
      (row.actor_id != null && !resourceId(row.actor_id)) ||
      !optionalText(row.actor_display_name) ||
      (row.actor_id == null && row.actor_display_name != null) ||
      (row.inquiry_status != null &&
        (row.action !== "inquiry_triaged" ||
          !["new", "closed"].some((s) => s === row.inquiry_status))) ||
      (category != null && row.category !== category) ||
      (action != null && row.action !== action) ||
      (actor != null && (row.actor_id ?? "system") !== actor) ||
      (subject != null && row.subject_id !== subject)
    )
      return false;
    if (bounds) {
      const time = micros(row.created_at);
      if (time < bounds[0] || time >= bounds[1]) return false;
    }
    previous = row.id;
  }
  return (
    page.next_before == null ||
    (page.events.length === 50 && page.next_before === previous)
  );
}
