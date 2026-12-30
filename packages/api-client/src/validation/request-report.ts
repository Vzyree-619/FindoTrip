import type { components } from "../schema.d.ts";
import { count, envelope, object, timestamp } from "./common.ts";

type S = components["schemas"];
const categories = [
  "accepted",
  "declined",
  "cancelled",
  "expired",
  "decided_elsewhere",
  "awaiting",
] as const;

// Loader data is serialized into the HTML. Refuse new fields until their
// visibility has been reviewed for both the platform and provider views.
function only(value: Record<string, unknown>, names: readonly string[]) {
  return Object.keys(value).every((key) => names.includes(key));
}

function outcomes(item: unknown): item is S["RequestOutcomes"] {
  if (
    !object(item) ||
    !count(item.submitted) ||
    !only(item, ["submitted", "mean_response_seconds", ...categories])
  )
    return false;
  let total = 0;
  for (const name of categories) {
    const value = item[name];
    if (!count(value)) return false;
    total += value;
  }
  const decided = Number(item.accepted) + Number(item.declined);
  return (
    total === item.submitted &&
    (decided
      ? count(item.mean_response_seconds)
      : item.mean_response_seconds == null)
  );
}

function id(value: unknown): value is string {
  return typeof value === "string" && /^[\w-]{1,120}$/.test(value);
}

export function isRequestReport(
  value: unknown,
  grouping: S["RequestGrouping"],
  filters: { from: string; to: string; waiting?: boolean; after?: string },
): value is S["RequestReportResponse"] {
  if (!envelope(value)) return false;
  const report = value.data;
  if (
    !only(report, [
      "grouping",
      "from",
      "to",
      "as_of",
      "matches",
      "groups",
      "outcomes",
      "next_after",
    ]) ||
    report.grouping !== grouping ||
    !timestamp(report.from) ||
    !timestamp(report.to) ||
    !timestamp(report.as_of) ||
    Date.parse(report.from) >= Date.parse(report.to) ||
    Date.parse(report.from) !== Date.parse(filters.from) ||
    Date.parse(report.to) !== Date.parse(filters.to) ||
    !count(report.matches) ||
    !outcomes(report.outcomes) ||
    report.matches >
      (filters.waiting
        ? report.outcomes.awaiting
        : report.outcomes.submitted) ||
    !Array.isArray(report.groups) ||
    report.groups.length > Math.min(12, report.matches) ||
    (!filters.after &&
      (report.groups.length !== Math.min(12, report.matches) ||
        report.matches > 12 !== (report.next_after != null))) ||
    (report.next_after != null &&
      (!id(report.next_after) || report.groups.length !== 12))
  )
    return false;
  const seen = new Set<string>();
  const remaining = { ...report.outcomes };
  for (const row of report.groups) {
    if (
      !object(row) ||
      !only(row, ["id", "label", "outcomes", "oldest_waiting"]) ||
      !id(row.id) ||
      row.id === filters.after ||
      seen.has(row.id) ||
      typeof row.label !== "string" ||
      !outcomes(row.outcomes) ||
      !row.outcomes.submitted ||
      (filters.waiting && !row.outcomes.awaiting)
    )
      return false;
    seen.add(row.id);
    for (const key of categories) {
      remaining[key] -= row.outcomes[key];
      if (remaining[key] < 0) return false;
    }
    const oldest = row.oldest_waiting;
    if (row.outcomes.awaiting > 0) {
      if (
        !object(oldest) ||
        !only(oldest, ["booking_id", "submitted_at"]) ||
        !id(oldest.booking_id) ||
        !timestamp(oldest.submitted_at) ||
        Date.parse(oldest.submitted_at) < Date.parse(report.from) ||
        Date.parse(oldest.submitted_at) >= Date.parse(report.to) ||
        Date.parse(oldest.submitted_at) > Date.parse(report.as_of)
      )
        return false;
    } else if (oldest != null) return false;
  }
  return (
    (filters.waiting ||
      filters.after != null ||
      report.next_after != null ||
      categories.every((key) => remaining[key] === 0)) &&
    (report.next_after == null ||
      report.next_after === report.groups.at(-1)?.id)
  );
}
