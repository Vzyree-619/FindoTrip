import {
  data,
  Form,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { AdminNavigation } from "../lib/admin-navigation";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type Promotion = {
  code: string;
  listing_id: string | null;
  discount_bps: number;
  min_total_minor: string;
  starts_at: string;
  ends_at: string;
  total_limit: number;
  customer_limit: number;
  enabled: boolean;
  held: number;
  redeemed: number;
};

const api = "/api/v1/admin/promotions";
const page = "/admin/promotions";
export const meta = () => [{ title: "Booking promotions · FindoTrip" }];
export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader({ request }: LoaderFunctionArgs) {
  const after = new URL(request.url).searchParams.get("after");
  const csrf = csrfCookie(request);
  try {
    const suffix = after ? "?" + new URLSearchParams({ after }) : "";
    const { response, body } = await identityRequest(request, api + suffix);
    const result = (
      body as {
        data?: { items: Promotion[]; next_after: string | null };
      }
    )?.data;
    if (response.ok && result && Array.isArray(result.items))
      return data({ list: result, csrf, error: null }, { headers: headers() });
    const error =
      response.status === 401
        ? "Sign in to manage promotions."
        : response.status === 403
          ? "Administrator access is required."
          : "Promotions could not be loaded.";
    return data(
      { list: null, csrf, error },
      {
        status: response.ok ? 502 : response.status,
        headers: headers(),
      },
    );
  } catch {
    return data(
      { list: null, csrf, error: "Promotions are temporarily unavailable." },
      {
        status: 503,
        headers: headers(),
      },
    );
  }
}

function hundredths(value: string) {
  if (!/^\d{1,11}(?:\.\d{1,2})?$/.test(value))
    throw new Error("Invalid amount");
  const [whole, fraction = ""] = value.split(".");
  return (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))).toString();
}

function pakistanTime(value: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))
    throw new Error("Invalid date");
  return value + ":00+05:00";
}

export async function action({ request }: ActionFunctionArgs) {
  const error = (status: number, message: string) =>
    data({ message }, { status, headers: headers() });
  if (request.headers.get("Origin") !== publicOrigin())
    return error(403, "The security check failed. Reload and try again.");
  let form;
  try {
    form = await readIdentityForm(request, 8192);
  } catch {
    return error(422, "Check the form fields.");
  }
  const value = (key: string) => form.get(key)?.trim() ?? "";
  const code = value("code").toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(code))
    return error(422, "Enter a code with 3–32 letters, numbers, or hyphens.");
  const operation = value("operation");
  let input: unknown;
  let method = "POST";
  let path = api;
  try {
    if (operation === "create")
      input = {
        code,
        listing_id: value("listing_id") || null,
        discount_bps: Number(hundredths(value("discount"))),
        min_total_minor: hundredths(value("minimum")),
        starts_at: pakistanTime(value("starts_at")),
        ends_at: pakistanTime(value("ends_at")),
        total_limit: Number(value("total_limit")),
        customer_limit: Number(value("customer_limit")),
      };
    else if (operation === "enable" || operation === "disable") {
      input = { enabled: operation === "enable" };
      method = "PUT";
      path += "/" + encodeURIComponent(code);
    } else return error(422, "Choose a promotion action.");
  } catch {
    return error(422, "Check the dates and amounts.");
  }
  try {
    const { response, body } = await identityRequest(
      request,
      path,
      method,
      input,
      false,
      value("csrf"),
    );
    if (response.ok)
      return redirect(
        new URL(request.url).pathname + new URL(request.url).search,
        {
          status: 303,
          headers: headers(),
        },
      );
    const result = body as { error?: { code?: string } };
    return error(
      response.status,
      result.error?.code === "PROMOTION_CODE_EXISTS"
        ? "A promotion with this code already exists."
        : response.status === 403
          ? "Administrator access and a valid security token are required."
          : "The promotion could not be saved. Check the form and try again.",
    );
  } catch {
    return error(503, "Promotions are temporarily unavailable.");
  }
}

const local = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  dateStyle: "medium",
  timeStyle: "short",
});

export default function AdminPromotions() {
  const { list, csrf, error } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const busy = useNavigation().state !== "idle";
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-5xl space-y-5 px-6 py-10"
    >
      <h1 className="text-3xl font-semibold">Booking promotions</h1>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      {list && (
        <>
          <AdminNavigation />
          {result?.message && (
            <p ref={feedback} tabIndex={-1} role="alert" className="notice">
              {result.message}
            </p>
          )}
          <section className="account-card">
            <h2 className="font-semibold">Create a promotion</h2>
            <Form method="post" className="account-form">
              <input type="hidden" name="csrf" value={csrf} />
              <label className="field">
                Promotion code
                <input name="code" required minLength={3} maxLength={32} />
              </label>
              <label className="field">
                Listing ID (optional)
                <input name="listing_id" maxLength={100} />
              </label>
              <label className="field">
                Discount (%)
                <input
                  name="discount"
                  type="number"
                  required
                  min="0.01"
                  max={90}
                  step="0.01"
                />
              </label>
              <label className="field">
                Minimum booking total (PKR)
                <input
                  name="minimum"
                  type="number"
                  required
                  min={0}
                  step="0.01"
                  defaultValue={0}
                />
              </label>
              <label className="field">
                Starts (Pakistan time)
                <input name="starts_at" type="datetime-local" required />
              </label>
              <label className="field">
                Ends (Pakistan time)
                <input name="ends_at" type="datetime-local" required />
              </label>
              <label className="field">
                Total redemption limit
                <input
                  name="total_limit"
                  type="number"
                  required
                  min={1}
                  max={1000000}
                />
              </label>
              <label className="field">
                Redemption limit per customer
                <input
                  name="customer_limit"
                  type="number"
                  required
                  min={1}
                  max={1000000}
                  defaultValue={1}
                />
              </label>
              <button name="operation" value="create" disabled={busy}>
                Create promotion
              </button>
            </Form>
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">Promotion usage</h2>
            {list.items.length === 0 && <p>No promotions on this page.</p>}
            {list.items.map((promotion) => (
              <article key={promotion.code} className="account-card space-y-2">
                <h3 className="font-semibold">
                  {promotion.code} ·{" "}
                  {promotion.enabled ? "Enabled" : "Disabled"}
                </h3>
                <p>
                  {promotion.discount_bps / 100}% off ·{" "}
                  {promotion.listing_id
                    ? `Listing ${promotion.listing_id}`
                    : "All listings"}
                </p>
                <p>
                  {local.format(new Date(promotion.starts_at))} to{" "}
                  {local.format(new Date(promotion.ends_at))} (Pakistan time)
                </p>
                <p>
                  Minimum PKR{" "}
                  {(Number(promotion.min_total_minor) / 100).toFixed(2)} · Limit{" "}
                  {promotion.total_limit} total, {promotion.customer_limit} per
                  customer
                </p>
                <p>
                  {promotion.held} held · {promotion.redeemed} redeemed
                </p>
                <Form method="post" className="account-form">
                  <input type="hidden" name="csrf" value={csrf} />
                  <input type="hidden" name="code" value={promotion.code} />
                  <button
                    name="operation"
                    value={promotion.enabled ? "disable" : "enable"}
                    disabled={busy}
                  >
                    {promotion.enabled
                      ? "Disable promotion"
                      : "Enable promotion"}
                  </button>
                </Form>
              </article>
            ))}
            {list.next_after && (
              <Link
                className="underline"
                to={
                  page + "?" + new URLSearchParams({ after: list.next_after })
                }
              >
                Next promotions
              </Link>
            )}
          </section>
        </>
      )}
    </main>
  );
}
