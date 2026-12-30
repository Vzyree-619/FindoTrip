import { pakistanInstant } from "./local-time.ts";

const dayPattern = /^\d{4}-\d\d-\d\d$/;
const instantPattern =
  /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-]\d\d:\d\d)$/;

// Date.parse alone normalizes impossible dates such as 31 April.
export function validDay(value: string) {
  if (value.startsWith("0000-") || !dayPattern.test(value)) return false;
  const parsed = Date.parse(value);
  return (
    Number.isFinite(parsed) && new Date(parsed).toISOString().startsWith(value)
  );
}

function validInstant(value: string) {
  return (
    instantPattern.test(value) &&
    validDay(value.slice(0, 10)) &&
    Number.isFinite(Date.parse(value))
  );
}

export function travelRange(kind: string, start: string, end: string) {
  if (!["property", "vehicle", "tour"].includes(kind)) return null;
  const stay = kind === "property";
  const from = stay ? start : pakistanInstant(start);
  const to = stay ? end : pakistanInstant(end);
  const valid = stay ? validDay : validInstant;
  if (!valid(from) || !valid(to)) return null;
  const span = Date.parse(to) - Date.parse(from);
  if (span <= 0 || (kind !== "tour" && span > 90 * 86400000)) return null;
  return { from, to };
}

export function validQuantity(value: string) {
  return /^[1-9]\d{0,3}$/.test(value) && Number(value) <= 1000;
}

// Build a local destination from typed travel fields. Never accept a redirect
// target, a price, a promotion code or an arbitrary URL from the login form.
export function availabilityAfterLogin(params: URLSearchParams) {
  if (
    ["listing", "resource_id", "quantity", "from", "to"].some(
      (key) => params.getAll(key).length !== 1,
    )
  )
    return null;
  const listing = params.get("listing") ?? "";
  const option = params.get("resource_id") ?? "";
  const id = /^[a-zA-Z0-9_-]{1,100}$/;
  if (!id.test(listing) || !id.test(option)) return null;
  const quantity = params.get("quantity") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  if (
    !validQuantity(quantity) ||
    !travelRange(validDay(from) ? "property" : "tour", from, to)
  )
    return null;
  return (
    "/availability/" +
    listing +
    "?" +
    new URLSearchParams({ resource_id: option, from, to, quantity })
  );
}
