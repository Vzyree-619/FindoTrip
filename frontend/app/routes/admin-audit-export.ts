import type { LoaderFunctionArgs } from "react-router";
import { readAuditPage } from "../lib/admin-audit.server";
import { auditCsv, auditStamp } from "../lib/audit-csv.server";
export async function loader({ request }: LoaderFunctionArgs) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  const { page, status, stamp } = await readAuditPage(request, true);
  if (!page)
    return new Response("Audit export unavailable.", { status, headers });
  const csv = auditCsv(page.events);
  if (stamp && stamp !== auditStamp(csv)) {
    return new Response(
      "This page has changed. Refresh audit history and review the events before exporting.",
      { status: 409, headers },
    );
  }
  headers.set("Content-Type", "text/csv; charset=utf-8");
  headers.set(
    "Content-Disposition",
    'attachment; filename="findotrip-audit.csv"',
  );
  return new Response(csv, { headers });
}
