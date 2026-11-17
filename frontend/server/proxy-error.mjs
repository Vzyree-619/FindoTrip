import { randomUUID } from "node:crypto";

export function writeProxyUnavailable(response) {
  if (!response?.writeHead || response.headersSent || response.writableEnded)
    return;

  const id = randomUUID();
  response.writeHead(503, {
    "content-type": "application/json",
    "cache-control": "no-store",
    "x-request-id": id,
  });
  response.end(
    JSON.stringify({
      error: {
        code: "DEPENDENCY_UNAVAILABLE",
        message: "API is unavailable.",
        request_id: id,
      },
    }),
  );
}
