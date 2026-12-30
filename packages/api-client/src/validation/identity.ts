import type { components } from "../schema.d.ts";
import { object, envelope, list, timestamp } from "./common.ts";
type Schemas = components["schemas"];
export function isHealth(value: unknown): value is Schemas["HealthResponse"] {
  return (
    envelope(value) &&
    value.data.status === "ok" &&
    typeof value.data.service === "string" &&
    typeof value.data.version === "string"
  );
}
export function isReady(value: unknown): value is Schemas["ReadyResponse"] {
  return (
    envelope(value) &&
    value.data.status === "ready" &&
    value.data.database === "up" &&
    typeof value.data.schema_version === "string"
  );
}
export function isVersion(value: unknown): value is Schemas["VersionResponse"] {
  return (
    envelope(value) &&
    ["service", "version", "api_version", "contract_version"].every(
      (key) => typeof value.data[key] === "string",
    )
  );
}

export function isMessage(value: unknown): value is Schemas["MessageResponse"] {
  return envelope(value) && typeof value.data.message === "string";
}
export function isMe(value: unknown): value is Schemas["MeResponse"] {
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
export function isTokens(value: unknown): value is Schemas["TokensResponse"] {
  return (
    envelope(value) &&
    ["access_token", "refresh_token", "session_id"].every(
      (key) => typeof value.data[key] === "string",
    ) &&
    value.data.token_type === "Bearer" &&
    typeof value.data.expires_in === "number"
  );
}
export function isSessions(
  value: unknown,
): value is Schemas["SessionsResponse"] {
  return (
    list(value) &&
    value.data.every(
      (v) =>
        ["id", "kind", "device_name", "expires_at", "created_at"].every(
          (key) => typeof v[key] === "string",
        ) &&
        typeof v.current === "boolean" &&
        timestamp(v.created_at) &&
        timestamp(v.expires_at),
    )
  );
}
export function isEnrollments(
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
        timestamp(v.updated_at) &&
        Array.isArray(v.history) &&
        v.history.every(
          (h) =>
            object(h) &&
            ["action", "reason", "at"].every(
              (key) => typeof h[key] === "string",
            ) &&
            timestamp(h.at),
        ),
    )
  );
}

export function isEnrollmentQueue(
  value: unknown,
): value is Schemas["EnrollmentQueueResponse"] {
  if (!isEnrollments(value) || !("next_before" in value)) return false;
  return (
    value.next_before === null ||
    (value.data.length > 0 &&
      typeof value.next_before === "string" &&
      value.next_before.length > 0 &&
      value.next_before.length < 128)
  );
}
