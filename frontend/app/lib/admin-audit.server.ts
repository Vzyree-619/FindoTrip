import { apiFailure, serverClient } from "./client.server";
import { auditFilters, readAuditQuery } from "./audit-page";
import { auditDownload } from "./audit-csv.server";

export async function readAuditPage(request: Request, download = false) {
  const query = readAuditQuery(new URL(request.url).searchParams, download);
  const { fields, before, stamp } = query;
  const failure = (status: number, error: string) => ({
    fields,
    before,
    stamp,
    status,
    error,
    page: null,
    exportUrl: null,
  });
  if (query.error) return failure(422, query.error);
  try {
    const { data: page } = await serverClient(request).adminAudit(
      auditFilters(query, true).toString(),
    );
    return {
      fields,
      before,
      stamp,
      status: 200,
      error: null,
      page,
      exportUrl: download ? null : auditDownload(query, page.events),
    };
  } catch (error) {
    const { status } = apiFailure(error);
    return failure(
      status,
      status === 401
        ? "Sign in to view audit history."
        : status === 403
          ? "Administrator access is required."
          : status === 422
            ? "Choose an action in the selected category and check the date range."
            : "Audit history is temporarily unavailable.",
    );
  }
}
