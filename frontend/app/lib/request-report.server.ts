import { apiFailure, serverClient } from "./client.server";
import { requestReportFilters } from "./report-window";

export async function readRequestReport(request: Request) {
  const url = new URL(request.url);
  const staff = url.pathname.toLowerCase().startsWith("/admin/");
  const base = staff ? "/admin/reports/providers" : "/manage/performance";
  const filters = requestReportFilters(url.searchParams);
  const common = { staff, base, filters };
  if (filters.error)
    return { ...common, report: null, error: filters.error, status: 422 };
  try {
    const { data: report } = await serverClient(request).requestReport(
      staff ? "providers" : "listings",
      {
        from: filters.start,
        to: filters.end,
        kind: filters.kind,
        waiting: filters.waiting,
        after: filters.after,
      },
    );
    return { ...common, report, error: null, status: 200 };
  } catch (issue) {
    const { status } = apiFailure(issue);
    const error =
      status === 401
        ? "Sign in to view this report."
        : status === 403
          ? staff
            ? "Administrator access is required."
            : "An approved provider account is required."
          : status === 422
            ? "Check the dates, service and page link."
            : "Request data is temporarily unavailable. Try again shortly.";
    return { ...common, report: null, error, status };
  }
}
