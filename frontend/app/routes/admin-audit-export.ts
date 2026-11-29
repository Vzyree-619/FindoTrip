import type { LoaderFunctionArgs } from "react-router";
import { auditFilters, readAuditPage } from "../lib/admin-audit.server";
import { ApiResponseError } from "../lib/api-client";
import { csvDocument } from "../lib/csv.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  try {
    const page = await readAuditPage(request, auditFilters(request));
    const rows = [
      ["id", "category", "action", "actor_id", "subject_id", "created_at"],
      ...page.events.map((event) => [
        event.id,
        event.category,
        event.action,
        event.actor_id,
        event.subject_id,
        event.created_at,
      ]),
    ];
    headers.set("Content-Type", "text/csv; charset=utf-8");
    headers.set(
      "Content-Disposition",
      'attachment; filename="findotrip-audit.csv"',
    );
    return new Response(csvDocument(rows), { headers });
  } catch (error) {
    return new Response("Audit export unavailable.", {
      status: error instanceof ApiResponseError ? error.status : 503,
      headers,
    });
  }
}
