import { auditId } from "../../../packages/api-client/src/validation/audit.ts";
import { reportWindow } from "./report-window.ts";

const controls = [
  "category",
  "action",
  "actor",
  "subject",
  "from",
  "to",
] as const;
export type AuditFields = Record<(typeof controls)[number], string>;
export type AuditQuery = {
  fields: AuditFields;
  before?: string;
  through?: string;
  stamp?: string;
  error?: string;
};
export const categoryLabel: Record<string, string> = {
  account: "Accounts",
  listing: "Listings",
  settings: "Platform settings",
  inquiry: "Inquiries",
  moderation: "Moderation",
};

export function readAuditQuery(
  params: URLSearchParams,
  download = false,
): AuditQuery {
  const fields = Object.fromEntries(
    controls.map((key) => [key, params.get(key)?.trim() ?? ""]),
  ) as AuditFields;
  const before = params.get("before") ?? undefined;
  const through = params.get("through") ?? undefined;
  const stamp = params.get("stamp") ?? undefined;
  const allowed = new Set<string>([
    ...controls,
    "before",
    ...(download ? ["through", "stamp"] : []),
  ]);
  const invalid = [...params.keys()].some(
    (k) => !allowed.has(k) || params.getAll(k).length !== 1,
  );
  let error: string | undefined;
  if (
    invalid ||
    (before !== undefined && !auditId(before)) ||
    (through !== undefined && !auditId(through)) ||
    (stamp !== undefined && (!through || !/^[\w-]{43}$/.test(stamp)))
  )
    error = "Use the filters on this page to open a valid audit link.";
  else if (fields.from || fields.to) {
    const { error: dateError } = reportWindow(
      new URLSearchParams({ from: fields.from, to: fields.to }),
    );
    if (dateError)
      error =
        "Choose both dates, from 1 to 93 days apart. The end date is excluded.";
  }
  if (
    !error &&
    (fields.subject.length > 120 ||
      /\p{Cc}/u.test(fields.subject) ||
      [fields.category, fields.action, fields.actor].some(
        (v) => v && !/^[\w-]{1,120}$/.test(v),
      ))
  )
    error = "Check the category, event and account or subject ID.";
  return { fields, before, through, stamp, error };
}

export function auditFilters(
  { fields, before, through }: AuditQuery,
  api = false,
) {
  const params = new URLSearchParams();
  for (const name of controls) {
    const v = fields[name];
    if (v)
      params.set(
        name,
        api && (name === "from" || name === "to") ? v + "T00:00:00+05:00" : v,
      );
  }
  if (before) params.set("before", before);
  if (through) params.set("through", through);
  return params;
}

export function auditLink(
  fields: AuditFields,
  change: Partial<AuditFields> = {},
  before?: string,
) {
  const query = auditFilters({
    fields: { ...fields, ...change },
    before,
  }).toString();
  return "/admin/audit" + (query ? "?" + query : "");
}
