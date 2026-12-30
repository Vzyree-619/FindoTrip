import { readBackendOrigin } from "../../server/config.mjs";
import { ApiResponseError, createApiClient } from "./api-client";
import { publicOrigin } from "./identity.server";

/** Only explicitly session-aware routes receive the browser cookie. */
export function serverClient(request?: Request, timeoutMs = 5000) {
  return createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
    cookie: request?.headers.get("Cookie"),
    timeoutMs,
  });
}

/** For cookie-authenticated actions that return JSON and do not set cookies.
 * Forward the *submitted* token so Rust can compare it with the session.
 * Never derive it from the cookie or accept an origin supplied by the form. */
export function actionClient(request: Request, submittedToken: string | null) {
  const origin = publicOrigin();
  if (request.method !== "POST" || request.headers.get("Origin") !== origin)
    throw new ApiResponseError(403, "CSRF_REJECTED", null);
  return createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
    cookie: request.headers.get("Cookie"),
    csrfToken: () => submittedToken,
    timeoutMs: 5000,
    fetch(input, init) {
      const headers = new Headers(init?.headers);
      headers.set("Origin", origin);
      return fetch(input, { ...init, headers });
    },
  });
}

/** Invalid successful responses must not be served as an HTTP success. */
export function apiFailure(error: unknown) {
  if (error instanceof ApiResponseError)
    return {
      status: error.status >= 400 ? error.status : 502,
      code: error.code,
    };
  return { status: 503, code: "UNAVAILABLE" };
}
