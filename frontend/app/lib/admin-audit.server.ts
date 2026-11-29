import { readBackendOrigin } from "../../server/config.mjs";
import { createApiClient } from "./api-client";

export function auditFilters(request: Request) {
  const query = new URL(request.url).searchParams;
  const filters = new URLSearchParams();
  for (const key of ["category", "subject", "before"]) {
    const value = query.get(key)?.trim();
    if (value) filters.set(key, value);
  }
  return filters;
}

export async function readAuditPage(
  request: Request,
  filters: URLSearchParams,
) {
  const client = createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
    cookie: request.headers.get("Cookie"),
  });
  return (await client.adminAudit(filters.toString())).data;
}
