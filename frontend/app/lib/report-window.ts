const pakistanDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Karachi",
});
const dayMs = 86_400_000;

function validDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000-")) return false;
  const date = new Date(day + "T00:00:00Z");
  return (
    Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day
  );
}

// Match the platform report's inclusive start and exclusive end. Do not use
// browser-local midnight, which shifts the cohort outside Pakistan.
export function reportWindow(q: URLSearchParams, now = Date.now()) {
  const from = q.get("from") ?? pakistanDay.format(now - 29 * dayMs);
  const to = q.get("to") ?? pakistanDay.format(now + dayMs);
  const duration = Date.parse(to) - Date.parse(from);
  const error =
    !validDay(from) ||
    !validDay(to) ||
    q.getAll("from").length > 1 ||
    q.getAll("to").length > 1
      ? "Choose valid report dates."
      : duration <= 0 || duration > 93 * dayMs
        ? "Choose a date range of 1 to 93 days."
        : null;
  return {
    from,
    to,
    error,
    start: from + "T00:00:00+05:00",
    end: to + "T00:00:00+05:00",
  };
}

export function requestReportFilters(query: URLSearchParams, now?: number) {
  const range = reportWindow(query, now);
  const kind = query.get("kind") || undefined;
  const waiting = query.get("waiting");
  const after = query.get("after");
  const validKind =
    kind === "property" || kind === "vehicle" || kind === "tour";
  const error =
    range.error ??
    ((kind && !validKind) ||
    (waiting !== null && waiting !== "true") ||
    (after !== null && !/^[a-zA-Z0-9_-]{1,120}$/.test(after)) ||
    ["kind", "waiting", "after"].some((k) => query.getAll(k).length > 1)
      ? "Choose a valid service, filter and report page."
      : null);
  return {
    from: range.from,
    to: range.to,
    kind: validKind ? (kind as "property" | "vehicle" | "tour") : undefined,
    waiting: waiting === "true",
    after: !error && after ? after : undefined,
    error,
    start: range.start,
    end: range.end,
  };
}

export function requestReportQuery(
  filters: ReturnType<typeof requestReportFilters>,
  after?: string,
) {
  const params = new URLSearchParams({ from: filters.from, to: filters.to });
  if (filters.kind) params.set("kind", filters.kind);
  if (filters.waiting) params.set("waiting", "true");
  if (after) params.set("after", after);
  return "?" + params;
}
