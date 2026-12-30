import type { LoaderFunctionArgs } from "react-router";
import { csvDocument } from "../lib/csv.server";
import { readRequestReport } from "../lib/request-report.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { report, status, filters, error } = await readRequestReport(request);
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (!report) return new Response(error, { status, headers });
  // This attachment represents the selected page only. No traveler fields,
  // private booking references or contact information are exported.
  const rows = [
    [
      "grouping",
      "id",
      "name",
      "from_inclusive",
      "to_exclusive",
      "as_of",
      "service",
      "waiting_groups_only",
      "submitted",
      "accepted",
      "declined",
      "awaiting",
      "cancelled",
      "expired",
      "decided_elsewhere",
      "mean_response_seconds",
    ],
    ...report.groups.map(({ id, label, outcomes: o }) => [
      report.grouping,
      id,
      label,
      report.from,
      report.to,
      report.as_of,
      filters.kind ?? "all",
      String(filters.waiting),
      o.submitted,
      o.accepted,
      o.declined,
      o.awaiting,
      o.cancelled,
      o.expired,
      o.decided_elsewhere,
      o.mean_response_seconds,
    ]),
  ];
  headers.set("Content-Type", "text/csv; charset=utf-8");
  headers.set(
    "Content-Disposition",
    `attachment; filename="findotrip-${report.grouping}-${filters.from}-page.csv"`,
  );
  return new Response(csvDocument(rows), { headers });
}
