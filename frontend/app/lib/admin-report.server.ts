import { createApiClient, ApiResponseError } from "./api-client";
import { readBackendOrigin } from "../../server/config.mjs";

const pakistanDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Karachi",
});
function isDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return (
    Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day
  );
}

export async function readAdminReport(request: Request) {
  const q = new URL(request.url).searchParams;
  const now = Date.now();
  const from = q.get("from") ?? pakistanDay.format(now - 29 * 86400000);
  const to = q.get("to") ?? pakistanDay.format(now + 86400000);
  const target = q.get("reply_target_hours") ?? "24";
  if (!isDay(from) || !isDay(to))
    return {
      from,
      to,
      target,
      report: null,
      error: "Choose valid report dates.",
      status: 422,
    };
  if (!/^\d{1,3}$/.test(target) || Number(target) < 1 || Number(target) > 168)
    return {
      from,
      to,
      target,
      report: null,
      error: "Choose a support reply target of 1 to 168 hours.",
      status: 422,
    };
  try {
    const client = createApiClient({
      origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
      cookie: request.headers.get("Cookie"),
    });
    const report = (
      await client.adminReport(
        `${from}T00:00:00+05:00`,
        `${to}T00:00:00+05:00`,
        Number(target),
      )
    ).data;
    return { from, to, target, report, error: null, status: 200 };
  } catch (error) {
    const status = error instanceof ApiResponseError ? error.status : 503;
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
