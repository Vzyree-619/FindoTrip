import { readBackendOrigin } from "../../server/config.mjs";
import { ApiResponseError, createApiClient } from "./api-client.ts";

export async function foundationStatus(request: Request) {
  // No request header or query parameter can choose this origin.
  const client = createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
    cookie: request.headers.get("Cookie"),
  });
  const [live, ready] = await Promise.allSettled([
    client.live(),
    client.ready(),
  ]);
  const failure =
    ready.status === "rejected" && ready.reason instanceof ApiResponseError
      ? ready.reason
      : null;
  return {
    checkedAt: new Date().toISOString(),
    api:
      live.status === "fulfilled"
        ? {
            state: "up" as const,
            version: live.value.data.version,
            requestId: live.value.request_id,
          }
        : { state: "down" as const, version: null, requestId: null },
    database:
      ready.status === "fulfilled"
        ? {
            state: "up" as const,
            detail: `Schema ${ready.value.data.schema_version} is ready.`,
            requestId: ready.value.request_id,
          }
        : {
            state: "unavailable" as const,
            detail:
              failure?.code === "SCHEMA_NOT_READY"
                ? "Database schema needs migration."
                : "Database readiness could not be confirmed.",
            requestId: failure?.requestId ?? null,
          },
  };
}
