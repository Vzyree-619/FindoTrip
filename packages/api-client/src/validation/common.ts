export function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function envelope(
  value: unknown,
): value is { data: Record<string, unknown>; request_id: string } {
  return (
    object(value) && object(value.data) && typeof value.request_id === "string"
  );
}
export function list(
  value: unknown,
): value is { data: Record<string, unknown>[]; request_id: string } {
  return (
    object(value) &&
    typeof value.request_id === "string" &&
    Array.isArray(value.data) &&
    value.data.every(object)
  );
}
export function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function calendarDate(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    value.startsWith("0000-")
  )
    return false;
  const time = Date.parse(value);
  return (
    Number.isFinite(time) && new Date(time).toISOString().startsWith(value)
  );
}

export function timestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:[.]\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
      value,
    ) &&
    calendarDate(value.slice(0, 10)) &&
    Number.isFinite(Date.parse(value))
  );
}

export function strings(value: unknown, keys: string[]) {
  return object(value) && keys.every((key) => typeof value[key] === "string");
}
export function optionalText(value: unknown) {
  return value == null || typeof value === "string";
}

export function minor(value: unknown): value is string {
  return typeof value === "string" && /^-?\d+$/.test(value);
}

export function counts(value: unknown, keys: string[]) {
  return object(value) && keys.every((key) => count(value[key]));
}

export function resourceId(value: unknown): value is string {
  return typeof value === "string" && /^[\w-]{1,120}$/.test(value);
}
