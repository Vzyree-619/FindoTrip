import { ApiResponseError } from "./api-client";
import { serverClient } from "./client.server";

import { reportWindow } from "./report-window";

export async function readAdminReport(request: Request) {
  const q = new URL(request.url).searchParams;
  const { from, to, start, end, error } = reportWindow(q);
  const target = q.get("reply_target_hours") ?? "24";
  if (error)
    return {
      from,
      to,
      target,
      report: null,
      error,
      status: 422,
    };
  if (
    q.getAll("reply_target_hours").length > 1 ||
    !/^\d{1,3}$/.test(target) ||
    Number(target) < 1 ||
    Number(target) > 168
  )
    return {
      from,
      to,
      target,
      report: null,
      error: "Choose a support reply target of 1 to 168 hours.",
      status: 422,
    };
  try {
    const client = serverClient(request);
    const report = (await client.adminReport(start, end, Number(target))).data;
    return { from, to, target, report, error: null, status: 200 };
  } catch (error) {
    const status =
      error instanceof ApiResponseError && error.status >= 400
        ? error.status
        : 503;
    const message =
      status === 401
        ? "Sign in to view reports."
        : status === 403
          ? "Administrator access is required."
          : status === 422
            ? "Choose a date range of 1 to 93 days."
            : "Reports are temporarily unavailable.";
    return { from, to, target, report: null, error: message, status };
  }
}
