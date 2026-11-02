import type { components } from "./schema.d.ts";

type Health = components["schemas"]["HealthResponse"];
type Ready = components["schemas"]["ReadyResponse"];
type Version = components["schemas"]["VersionResponse"];
type Fetch = typeof globalThis.fetch;

export class ApiUnavailableError extends Error {
  constructor() {
    super("The backend is unavailable. Please try again.");
  }
}

export class ApiResponseError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string | null;
  constructor(status: number, code: string, requestId: string | null) {
    super("The backend could not complete this request.");
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function envelope(
  value: unknown,
): value is { data: Record<string, unknown>; request_id: string } {
  return (
    object(value) && object(value.data) && typeof value.request_id === "string"
  );
}
function isHealth(value: unknown): value is Health {
  return (
    envelope(value) &&
    value.data.status === "ok" &&
    typeof value.data.service === "string" &&
    typeof value.data.version === "string"
  );
}
function isReady(value: unknown): value is Ready {
  return (
    envelope(value) &&
    value.data.status === "ready" &&
    value.data.database === "up" &&
    typeof value.data.schema_version === "string"
  );
}
function isVersion(value: unknown): value is Version {
  return (
    envelope(value) &&
    ["service", "version", "api_version", "contract_version"].every(
      (key) => typeof value.data[key] === "string",
    )
  );
}

type Schemas = components["schemas"];
function isMessage(value: unknown): value is Schemas["MessageResponse"] {
  return envelope(value) && typeof value.data.message === "string";
}
function isMe(value: unknown): value is Schemas["MeResponse"] {
  return (
    envelope(value) &&
    ["id", "email", "display_name"].every(
      (key) => typeof value.data[key] === "string",
    ) &&
    typeof value.data.email_verified === "boolean" &&
    typeof value.data.is_admin === "boolean" &&
    Array.isArray(value.data.capabilities) &&
    value.data.capabilities.every((v) => typeof v === "string") &&
    object(value.data.preferences) &&
    typeof value.data.preferences.language === "string" &&
    typeof value.data.preferences.marketing === "boolean"
  );
}
function isTokens(value: unknown): value is Schemas["TokensResponse"] {
  return (
    envelope(value) &&
    ["access_token", "refresh_token", "session_id"].every(
      (key) => typeof value.data[key] === "string",
    ) &&
    value.data.token_type === "Bearer" &&
    typeof value.data.expires_in === "number"
  );
}
function list(
  value: unknown,
): value is { data: Record<string, unknown>[]; request_id: string } {
  return (
    object(value) &&
    typeof value.request_id === "string" &&
    Array.isArray(value.data) &&
    value.data.every(object)
  );
}
function isSessions(value: unknown): value is Schemas["SessionsResponse"] {
  return (
    list(value) &&
    value.data.every(
      (v) =>
        ["id", "kind", "device_name", "expires_at", "created_at"].every(
          (key) => typeof v[key] === "string",
        ) && typeof v.current === "boolean",
    )
  );
}
function isEnrollments(
  value: unknown,
): value is Schemas["EnrollmentsResponse"] {
  return (
    list(value) &&
    value.data.every(
      (v) =>
        [
          "id",
          "user_id",
          "capability",
          "status",
          "legal_name",
          "business_name",
          "phone",
          "address",
          "updated_at",
        ].every((key) => typeof v[key] === "string") &&
        Array.isArray(v.history) &&
        v.history.every(
          (h) =>
            object(h) &&
            ["action", "reason", "at"].every(
              (key) => typeof h[key] === "string",
            ),
        ),
    )
  );
}

export function createApiClient(options: {
  origin: string;
  cookie?: string | null;
  /** Native clients keep short-lived access tokens in memory; refresh belongs to the auth layer. */
  accessToken?: () => string | null;
  csrfToken?: () => string | null;
  fetch?: Fetch;
  timeoutMs?: number;
}) {
  const transport = options.fetch ?? globalThis.fetch;
  if (options.cookie && options.accessToken) {
    throw new Error(
      "Select one authentication transport: cookie or bearer token",
    );
  }
  const origin = new URL(options.origin);
  if (
    !["http:", "https:"].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("API origin must be a fixed HTTP(S) origin");
  }
  async function request<T>(
    path: string,
    validate: (value: unknown) => value is T,
    method = "GET",
    input?: unknown,
  ): Promise<T> {
    // AbortSignal.timeout is unavailable in some native runtimes. AbortController
    // and timers work with standard browser, Node, and React Native fetch adapters.
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? 4000,
    );
    try {
      let response: Response;
      try {
        const token = options.accessToken?.();
        response = await transport(new URL(path, origin).toString(), {
          method,
          ...(input !== undefined ? { body: JSON.stringify(input) } : {}),
          headers: {
            ...(input !== undefined
              ? { "Content-Type": "application/json" }
              : {}),
            ...(options.csrfToken?.()
              ? { "X-CSRF-Token": options.csrfToken()! }
              : {}),
            Accept: "application/json",
            ...(options.cookie ? { Cookie: options.cookie } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: options.accessToken ? "omit" : "same-origin",
          redirect: "error",
          cache: "no-store",
          signal: controller.signal,
        });
      } catch {
        throw new ApiUnavailableError();
      }
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        if (controller.signal.aborted) throw new ApiUnavailableError();
        throw new ApiResponseError(
          response.status,
          "INVALID_RESPONSE",
          response.headers.get("x-request-id"),
        );
      }
      if (!response.ok) {
        const detail = object(body) && object(body.error) ? body.error : null;
        const code =
          typeof detail?.code === "string" && /^[A-Z_]{1,60}$/.test(detail.code)
            ? detail.code
            : "HTTP_ERROR";
        throw new ApiResponseError(
          response.status,
          code,
          typeof detail?.request_id === "string" ? detail.request_id : null,
        );
      }
      if (!validate(body))
        throw new ApiResponseError(
          response.status,
          "INVALID_RESPONSE",
          response.headers.get("x-request-id"),
        );
      return body;
    } finally {
      clearTimeout(timeout);
    }
  }
  return {
    register: (input: components["schemas"]["RegisterInput"]) =>
      request("/api/v1/auth/register", isMessage, "POST", input),
    mobileLogin: (input: components["schemas"]["LoginInput"]) =>
      request("/api/v1/auth/mobile/login", isTokens, "POST", input),
    mobileRefresh: (token: string) =>
      request("/api/v1/auth/mobile/refresh", isTokens, "POST", { token }),
    logout: () => request("/api/v1/auth/logout", isMessage, "POST"),
    me: () => request("/api/v1/me", isMe),
    forgotPassword: (email: string) =>
      request("/api/v1/auth/password/forgot", isMessage, "POST", { email }),
    resetPassword: (token: string, password: string) =>
      request("/api/v1/auth/password/reset", isMessage, "POST", {
        token,
        password,
      }),
    verifyEmail: (token: string) =>
      request("/api/v1/auth/email/verify", isMessage, "POST", { token }),
    updateProfile: (input: components["schemas"]["ProfileInput"]) =>
      request("/api/v1/me", isMe, "PATCH", input),
    changePassword: (input: components["schemas"]["PasswordInput"]) =>
      request("/api/v1/me/password", isMessage, "POST", input),
    deactivate: (password: string) =>
      request("/api/v1/me/deactivate", isMessage, "POST", { password }),
    sessions: () => request("/api/v1/me/sessions", isSessions),
    revokeSession: (sessionId: string) =>
      request(
        `/api/v1/me/sessions/${encodeURIComponent(sessionId)}`,
        isMessage,
        "DELETE",
      ),
    enrollments: () => request("/api/v1/me/enrollments", isEnrollments),
    saveEnrollment: (input: components["schemas"]["EnrollmentInput"]) =>
      request("/api/v1/me/enrollments", isEnrollments, "PUT", input),
    adminEnrollments: () => request("/api/v1/admin/enrollments", isEnrollments),
    decideEnrollment: (
      id: string,
      input: components["schemas"]["DecisionInput"],
    ) =>
      request(
        `/api/v1/admin/enrollments/${encodeURIComponent(id)}/decision`,
        isMessage,
        "POST",
        input,
      ),
    live: () => request("/api/v1/health/live", isHealth),
    ready: () => request("/api/v1/health/ready", isReady),
    version: () => request("/api/v1/version", isVersion),
  };
}
