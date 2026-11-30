import {
  Form,
  Link,
  data,
  redirect,
  useLoaderData,
  useActionData,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { useState } from "react";
import type { components } from "../api/schema";
import { createApiClient, ApiResponseError } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";
import {
  identityRequest,
  readIdentityForm,
  publicOrigin,
  csrfCookie,
} from "../lib/identity.server";
type S = components["schemas"];
type Config = S["ConfigInput"];
const tomorrow = () =>
  new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const rupees = (minor: string) => String(Number(minor) / 100);
function minor(v: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(v))
    throw new Error("Enter a nonnegative amount with up to two decimals.");
  const [a, b = ""] = v.split(".");
  return (BigInt(a) * 100n + BigInt(b.padEnd(2, "0"))).toString();
}
const percent = (v: string) => Number(minor(v));
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Availability and pricing · FindoTrip" }];
export async function loader({ request, params }: LoaderFunctionArgs) {
  const client = createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
    cookie: request.headers.get("Cookie"),
    timeoutMs: 10000,
  });
  const manage = new URL(request.url).pathname.startsWith("/inventory/");
  let config: S["InventoryConfig"] | null = null;
  let listing: S["ListingDto"] | null = null;
  let resources: S["ResourceOptions"] | null = null;
  let calendar: S["Availability"][] = [];
  let quote: S["QuoteDto"] | null = null;
  let error: string | null = null;
  let status = 200;
  const query = new URL(request.url).searchParams;
  try {
    if (params.quoteId) {
      quote = (await client.quote(params.quoteId)).data;
    } else if (manage) {
      config = (await client.inventoryConfig(params.id!)).data;
      listing = config.listing;
      if (query.get("resource_id") && query.get("start")) {
        calendar = (
          await client.providerCalendar(
            params.id!,
            new URLSearchParams({
              resource_id: query.get("resource_id")!,
              start: query.get("start")!,
              days: query.get("days") ?? "7",
            }).toString(),
          )
        ).data;
      }
    } else {
      listing = (await client.listing(params.id!)).data;
      resources = (await client.inventoryResources(params.id!)).data;
      if (query.get("resource_id") && query.get("start")) {
        calendar = (
          await client.calendar(
            params.id!,
            new URLSearchParams({
              resource_id: query.get("resource_id")!,
              start: query.get("start")!,
              days: query.get("days") ?? "7",
            }).toString(),
          )
        ).data;
      }
    }
  } catch (e) {
    status = e instanceof ApiResponseError ? e.status : 503;
    error =
      status === 410
        ? "This quote has expired. Check current availability and request a new quote."
        : status === 401
          ? "Sign in to continue."
          : status === 403 || status === 404
            ? "This resource, permission or unexpired quote is not available to your account."
            : status === 422
              ? "Check the dates, timezone and calendar range."
              : "Availability service unavailable. Please try again.";
  }
  return data(
    {
      manage,
      config,
      listing,
      resources,
      calendar,
      quote,
      error,
      csrf: csrfCookie(request),
      start: query.get("start") ?? tomorrow(),
      resource: query.get("resource_id") ?? "",
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data(
      {
        error: "Security check failed.",
        availability: null,
        alternatives: null,
      },
      { status: 403 },
    );
  let form: URLSearchParams;
  try {
    form = await readIdentityForm(request, 131072);
  } catch {
    return data(
      {
        error: "Form too large or invalid.",
        availability: null,
        alternatives: null,
      },
      { status: 413 },
    );
  }
  const v = (k: string) => form.get(k) ?? "";
  const intent = v("intent");
  let path: string;
  let method = "POST";
  let input: unknown;
  try {
    if (intent === "configure") {
      const client = createApiClient({
        origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
        cookie: request.headers.get("Cookie"),
      });
      const prior = (await client.inventoryConfig(params.id!)).data;
      const listing = prior.listing;
      const old = prior.configuration;
      const resourceList =
        listing.kind === "property"
          ? (listing.property?.rooms ?? []).map((r) => ({
              id: r.id!,
              rate_minor: minor(v(`rate_${r.id}`)),
            }))
          : listing.kind === "vehicle"
            ? [{ id: listing.id, rate_minor: minor(v(`rate_${listing.id}`)) }]
            : [];
      const payload: Config = {
        expected_version: Number(v("version")),
        timezone: v("timezone"),
        min_stay: Number(v("min_stay")),
        max_stay: Number(v("max_stay")),
        buffer_minutes: Number(v("buffer_minutes")),
        fee_minor: minor(v("fee")),
        tax_bps: percent(v("tax")),
        discount_bps: percent(v("discount")),
        resources: resourceList,
        days: [],
        departures: [],
        vehicle_blocks: [],
        rules: [],
      };
      if (v("day_start")) {
        const start = new Date(v("day_start") + "T00:00:00Z"),
          end = new Date(v("day_end") + "T00:00:00Z");
        const count = (end.getTime() - start.getTime()) / 86400000;
        if (!Number.isInteger(count) || count < 1 || count > 100)
          throw new Error(
            "Choose a calendar range of 1–100 nights, with the last date excluded.",
          );
        payload.days = Array.from({ length: count }, (_, i) => ({
          resource_id: v("day_resource"),
          date: new Date(start.getTime() + i * 86400000)
            .toISOString()
            .slice(0, 10),
          capacity: Number(v("capacity")),
          blocked: Number(v("blocked")),
        }));
      }
      const n = Number(v("rule_count"));
      if (n > 100 || n < 0 || !Number.isInteger(n))
        throw new Error("Too many price rules.");
      for (let i = 0; i < n; i++) {
        if (form.has(`rule_${i}_remove`)) continue;
        payload.rules.push({
          id: v(`rule_${i}_id`),
          resource_id: v(`rule_${i}_resource`),
          kind: v(`rule_${i}_kind`),
          start: v(`rule_${i}_start`),
          end: v(`rule_${i}_end`),
          weekdays: form.getAll(`rule_${i}_weekdays`).map(Number),
          priority: Number(v(`rule_${i}_priority`)),
          rate_minor: minor(v(`rule_${i}_rate`)),
          multiplier_bps: percent(v(`rule_${i}_multiplier`)),
        });
      }
      const departures = Number(v("departure_count"));
      if (departures > 100 || departures < 0 || !Number.isInteger(departures))
        throw new Error("Too many departures.");
      for (let i = 0; i < departures; i++)
        payload.departures.push({
          id: v(`departure_${i}_id`),
          start: v(`departure_${i}_start`),
          end: v(`departure_${i}_end`),
          private: v(`departure_${i}_private`) === "private",
          capacity: Number(v(`departure_${i}_capacity`)),
          blocked: Number(v(`departure_${i}_blocked`)),
          active: !form.has(`departure_${i}_remove`),
          rate_minor: minor(v(`departure_${i}_rate`)),
        });
      const blocks = Number(v("block_count"));
      if (blocks > 100 || blocks < 0 || !Number.isInteger(blocks))
        throw new Error("Too many blocks.");
      for (let i = 0; i < blocks; i++)
        payload.vehicle_blocks.push({
          id: v(`block_${i}_id`),
          start: v(`block_${i}_start`),
          end: v(`block_${i}_end`),
          active: !form.has(`block_${i}_remove`),
        });
      if (!old && listing.kind === "tour" && !payload.departures.length)
        throw new Error("Add a departure to configure this tour.");
      input = payload;
      path = `/provider/listings/${encodeURIComponent(params.id!)}/inventory`;
      method = "PUT";
    } else {
      if (!["availability", "quote", "alternatives"].includes(intent))
        throw new Error("Unknown action.");
      input = {
        resource_id: v("resource_id"),
        start: v("start"),
        end: v("end"),
        quantity: Number(v("quantity")),
        ...(intent === "quote" && v("promotion_code").trim()
          ? { promotion_code: v("promotion_code").trim() }
          : {}),
      };
      path = `/listings/${encodeURIComponent(params.id!)}/${intent === "quote" ? "quotes" : intent}`;
    }
    const { response, body } = await identityRequest(
      request,
      `/api/v1${path}`,
      method,
      input,
      intent === "availability" || intent === "alternatives",
      v("csrf"),
    );
    const result = body as {
      data?: S["Availability"] | S["QuoteDto"] | S["Availability"][];
      error?: { code: string };
    };
    if (!response.ok)
      return data(
        {
          error:
            result.error?.code === "PROMOTION_UNAVAILABLE"
              ? "This promotion is unavailable for these dates, prices, or redemption limits."
              : response.status === 409
                ? "Capacity or configuration changed, or another interval conflicts. Reload and check again."
                : response.status === 401
                  ? "Sign in again to request a quote."
                  : response.status === 403
                    ? "Permission or security check failed."
                    : result.error?.code === "STAY_RESTRICTION"
                      ? "This stay does not meet the configured minimum or maximum nights."
                      : "Check resource ownership, dates, amounts and capacity. The complete update was rejected.",
          availability: null,
          alternatives: null,
        },
        { status: response.status },
      );
    if (intent === "configure")
      return redirect(`/inventory/${params.id}`, {
        headers: { "Cache-Control": "no-store" },
      });
    if (intent === "quote")
      return redirect(`/quotes/${(result.data as S["QuoteDto"]).id}`);
    return data({
      error: null,
      availability:
        intent === "availability" ? (result.data as S["Availability"]) : null,
      alternatives:
        intent === "alternatives" ? (result.data as S["Availability"][]) : null,
    });
  } catch (e) {
    return data(
      {
        error:
          e instanceof ApiResponseError
            ? "The configuration or session is unavailable."
            : e instanceof Error
              ? e.message
              : "Request failed.",
        availability: null,
        alternatives: null,
      },
      { status: 422 },
    );
  }
}
function Field({
  name,
  label,
  value = "",
  type = "text",
  required = true,
}: {
  name: string;
  label: string;
  value?: string | number;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="field">
      {label}
      <input name={name} type={type} defaultValue={value} required={required} />
    </label>
  );
}
function Resources({
  name,
  value,
  items,
}: {
  name: string;
  value?: string;
  items: { id: string; label: string }[];
}) {
  return (
    <label className="field">
      Room / vehicle / departure
      <select name={name} defaultValue={value ?? items[0]?.id} required>
        {items.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </select>
    </label>
  );
}
function Breakdown({ item }: { item: S["Availability"] }) {
  return (
    <section className="account-card my-5">
      <h2>{item.state.replaceAll("_", " ")}</h2>
      <p>
        {item.start} → {item.end} · {item.available_units} units free
      </p>
      <p>
        {item.timezone} · Pricing version {item.configuration_version}
      </p>
      {item.total_minor && (
        <p className="my-3 text-xl font-semibold">
          PKR {rupees(item.total_minor)}
        </p>
      )}
      {item.promotion && (
        <p>
          Promotion {item.promotion.code} saves PKR{" "}
          {rupees(item.promotion.discount_minor)} on PKR{" "}
          {rupees(item.promotion.original_total_minor)}.
        </p>
      )}
      {item.lines.map((line, i) => {
        const l = line as Record<string, unknown>;
        return (
          <article key={i} className="my-3 border-t pt-3">
            <p>
              {String(l.date)} · {String(l.quantity)} units · Base PKR{" "}
              {rupees(String(l.base_minor))}
            </p>
            <p>
              After multiplier: PKR {rupees(String(l.multiplied_minor))};
              discount: PKR {rupees(String(l.discount_minor))}; fee: PKR{" "}
              {rupees(String(l.fee_minor))}; tax: PKR{" "}
              {rupees(String(l.tax_minor))}
            </p>
            <p>Line total: PKR {rupees(String(l.total_minor))}</p>
          </article>
        );
      })}
    </section>
  );
}
function Configure({ cfg, csrf }: { cfg: S["InventoryConfig"]; csrf: string }) {
  const c = cfg.configuration,
    l = cfg.listing;
  const resources =
    l.kind === "property"
      ? (l.property?.rooms ?? []).map((r) => ({
          id: r.id!,
          label: r.name,
          rate: r.rate_minor,
        }))
      : l.kind === "vehicle"
        ? [{ id: l.id, label: l.title, rate: l.rate_minor }]
        : [];
  const [rules, setRules] = useState<S["RuleInput"][]>(c?.rules ?? []);
  const [departures, setDepartures] = useState<S["DepartureInput"][]>(
    c?.departures ?? [],
  );
  const [blocks, setBlocks] = useState<S["WindowInput"][]>(
    c?.vehicle_blocks ?? [],
  );
  const choices = [
    ...resources,
    ...departures.map((d) => ({
      id: d.id,
      label: d.start || "New departure",
      rate: d.rate_minor,
    })),
  ];
  return (
    <Form method="post" className="account-card account-form">
      <input type="hidden" name="intent" value="configure" />
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="version" value={cfg.version} />
      <h2>Inventory and pricing settings</h2>
      <p>
        Version {cfg.version}. Changes are atomic. A quote does not reserve
        capacity.
      </p>
      <Field
        name="timezone"
        label="Service timezone"
        value={c?.timezone ?? "Asia/Karachi"}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Field
          name="min_stay"
          label="Minimum nights"
          value={c?.min_stay ?? 1}
          type="number"
        />
        <Field
          name="max_stay"
          label="Maximum nights"
          value={c?.max_stay ?? 30}
          type="number"
        />
        <Field
          name="buffer_minutes"
          label="Vehicle turnaround (minutes)"
          value={c?.buffer_minutes ?? 0}
          type="number"
        />
        <Field
          name="fee"
          label="Fixed fee per quote (PKR)"
          value={rupees(c?.fee_minor ?? "0")}
        />
        <Field
          name="tax"
          label="Configured tax (%)"
          value={(c?.tax_bps ?? 0) / 100}
        />
        <Field
          name="discount"
          label="Verified-account discount (%)"
          value={(c?.discount_bps ?? 0) / 100}
        />
      </div>
      {resources.map((r) => (
        <Field
          key={r.id}
          name={`rate_${r.id}`}
          label={`${r.label} base rate (PKR)`}
          value={rupees(
            c?.resources.find((x) => x.id === r.id)?.rate_minor ?? r.rate,
          )}
        />
      ))}
      {l.kind === "property" && (
        <fieldset className="rounded-xl border p-4">
          <legend>Set room-night capacity / blocks</legend>
          <Resources name="day_resource" items={resources} />
          <Field
            name="day_start"
            label="First night"
            type="date"
            required={false}
          />
          <Field
            name="day_end"
            label="End date (excluded)"
            type="date"
            required={false}
          />
          <Field
            name="capacity"
            label="Total rooms for each night"
            type="number"
            value={1}
          />
          <Field
            name="blocked"
            label="Blocked rooms for each night"
            type="number"
            value={0}
          />
          <p>
            Leave dates empty to preserve existing dates. Up to 100 nights per
            update; capacity cannot fall below active allocations.
          </p>
        </fieldset>
      )}
      <input type="hidden" name="departure_count" value={departures.length} />
      {l.kind === "tour" && (
        <>
          <h3 className="text-xl">Departures</h3>
          {departures.map((d, i) => (
            <fieldset key={d.id} className="rounded-xl border p-4">
              <input type="hidden" name={`departure_${i}_id`} value={d.id} />
              <Field
                name={`departure_${i}_start`}
                label="Starts at (include timezone offset)"
                value={d.start}
              />
              <Field
                name={`departure_${i}_end`}
                label="Ends at (include timezone offset)"
                value={d.end}
              />
              <label className="field">
                Type
                <select
                  name={`departure_${i}_private`}
                  defaultValue={d.private ? "private" : "shared"}
                >
                  <option value="shared">Shared seats</option>
                  <option value="private">Private group</option>
                </select>
              </label>
              <Field
                name={`departure_${i}_capacity`}
                label="Seat / group capacity"
                type="number"
                value={d.capacity}
              />
              <Field
                name={`departure_${i}_blocked`}
                label="Blocked capacity"
                type="number"
                value={d.blocked}
              />
              <Field
                name={`departure_${i}_rate`}
                label="Base rate (PKR; private group or shared person)"
                value={rupees(d.rate_minor)}
              />
              <label>
                <input
                  type="checkbox"
                  name={`departure_${i}_remove`}
                  defaultChecked={!d.active}
                />{" "}
                Disable departure
              </label>
            </fieldset>
          ))}
          <button
            type="button"
            onClick={() =>
              setDepartures([
                ...departures,
                {
                  id: crypto.randomUUID(),
                  start: "",
                  end: "",
                  private: l.tour?.departure_policy === "private",
                  capacity: l.tour?.capacity ?? 1,
                  blocked: 0,
                  active: true,
                  rate_minor: l.rate_minor,
                },
              ])
            }
          >
            Add departure
          </button>
          <p>
            Example time: {tomorrow()}T10:00:00+05:00. Offsets must match the
            service timezone. Overlapping guide departures are rejected across
            all your listings.
          </p>
        </>
      )}
      <input type="hidden" name="block_count" value={blocks.length} />
      {l.kind === "vehicle" && (
        <>
          <h3 className="text-xl">Vehicle blocks</h3>
          {blocks.map((b, i) => (
            <fieldset key={b.id} className="rounded-xl border p-4">
              <input type="hidden" name={`block_${i}_id`} value={b.id} />
              <Field
                name={`block_${i}_start`}
                label="Blocked from (include timezone offset)"
                value={b.start}
              />
              <Field
                name={`block_${i}_end`}
                label="Blocked until (before turnaround buffer)"
                value={b.end}
              />
              <label>
                <input
                  type="checkbox"
                  name={`block_${i}_remove`}
                  defaultChecked={!b.active}
                />{" "}
                Disable block
              </label>
            </fieldset>
          ))}
          <button
            type="button"
            onClick={() =>
              setBlocks([
                ...blocks,
                { id: crypto.randomUUID(), start: "", end: "", active: true },
              ])
            }
          >
            Add vehicle block
          </button>
        </>
      )}
      <h3 className="text-xl">Price rules</h3>
      <input type="hidden" name="rule_count" value={rules.length} />
      {rules.map((r, i) => (
        <fieldset key={r.id} className="rounded-xl border p-4">
          <input type="hidden" name={`rule_${i}_id`} value={r.id} />
          <Resources
            name={`rule_${i}_resource`}
            value={r.resource_id}
            items={choices}
          />
          <label className="field">
            Rule type
            <select name={`rule_${i}_kind`} defaultValue={r.kind}>
              <option value="daily">Exact daily override</option>
              <option value="seasonal">Seasonal rate</option>
              <option value="event">Event multiplier</option>
            </select>
          </label>
          <Field
            name={`rule_${i}_start`}
            label="First date"
            type="date"
            value={r.start}
          />
          <Field
            name={`rule_${i}_end`}
            label="End date (excluded; next day for daily override)"
            type="date"
            value={r.end}
          />
          <Field
            name={`rule_${i}_priority`}
            label="Priority (higher wins)"
            type="number"
            value={r.priority}
          />
          <Field
            name={`rule_${i}_rate`}
            label="Rate (PKR)"
            value={rupees(r.rate_minor)}
          />
          <Field
            name={`rule_${i}_multiplier`}
            label="Multiplier (%; 100 = unchanged)"
            value={r.multiplier_bps / 100}
          />
          <div className="flex flex-wrap gap-3">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
              (d, index) => (
                <label key={d}>
                  <input
                    name={`rule_${i}_weekdays`}
                    type="checkbox"
                    value={index}
                    defaultChecked={r.weekdays.includes(index)}
                  />
                  {d}
                </label>
              ),
            )}
          </div>
          <label>
            <input type="checkbox" name={`rule_${i}_remove`} /> Remove rule
          </label>
        </fieldset>
      ))}
      <button
        type="button"
        disabled={!choices.length}
        onClick={() =>
          setRules([
            ...rules,
            {
              id: crypto.randomUUID(),
              resource_id: choices[0]?.id ?? "",
              kind: "seasonal",
              start: tomorrow(),
              end: tomorrow(),
              weekdays: [0, 1, 2, 3, 4, 5, 6],
              priority: 0,
              rate_minor: "0",
              multiplier_bps: 10000,
            },
          ])
        }
      >
        Add price rule
      </button>
      <button>Save inventory and pricing</button>
      <Link className="underline" to={`/availability/${l.id}`}>
        View customer calendar
      </Link>
    </Form>
  );
}
export default function Inventory() {
  const {
    manage,
    config,
    listing,
    resources,
    calendar,
    quote,
    error,
    csrf,
    start,
    resource,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const [selected, setSelected] = useState(
    resource || resources?.resources[0]?.id || "",
  );
  const option = resources?.resources.find((r) => r.id === selected);
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b bg-white">
        <nav className="mx-auto flex max-w-6xl gap-5 px-6 py-5">
          <Link to="/" className="mr-auto text-forest">
            FindoTrip
          </Link>
          <Link to="/catalog">Explore</Link>
          <Link to="/manage">My listings</Link>
          <Link to="/account">Account</Link>
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-6 py-12">
        <h1 className="mb-6 text-3xl font-semibold">
          {quote
            ? "Your price quote"
            : (listing?.title ?? "Availability and pricing")}
        </h1>
        <div aria-live="polite">
          {error && (
            <p role="alert" className="notice">
              {error}
            </p>
          )}
          {result?.error && (
            <p role="alert" className="notice my-5">
              {result.error}
            </p>
          )}
          {busy && <p>Checking…</p>}
        </div>
        {!error && (
          <fieldset disabled={busy} className="border-0 p-0">
            {manage && config ? (
              <>
                <Configure key={config.version} cfg={config} csrf={csrf} />
                <Form method="get" className="account-card account-form">
                  <h2>Provider calendar (including unpublished listings)</h2>
                  <Resources
                    name="resource_id"
                    value={resource}
                    items={
                      config.listing.kind === "property"
                        ? (config.listing.property?.rooms ?? []).map((r) => ({
                            id: r.id!,
                            label: r.name,
                          }))
                        : config.listing.kind === "vehicle"
                          ? [
                              {
                                id: config.listing.id,
                                label: config.listing.title,
                              },
                            ]
                          : (config.configuration?.departures ?? []).map(
                              (d) => ({ id: d.id, label: d.start }),
                            )
                    }
                  />
                  <Field
                    name="start"
                    label="First date"
                    type="date"
                    value={start}
                  />
                  <Field
                    name="days"
                    label="Days (1–100)"
                    type="number"
                    value={7}
                  />
                  <button>Show provider calendar</button>
                </Form>
                {calendar.map((d, i) => (
                  <p key={i}>
                    {d.start}: {d.state.replaceAll("_", " ")} ·{" "}
                    {d.available_units} units free{" "}
                    {d.total_minor ? `· PKR ${rupees(d.total_minor)}` : ""}
                  </p>
                ))}
              </>
            ) : quote ? (
              <>
                <p className="notice">
                  Expires {quote.expires_at}. This price is an observation, not
                  a reservation or payment.
                </p>
                {quote.configuration_changed && (
                  <p role="status" className="notice">
                    Pricing or inventory settings changed since this quote.
                    Check current availability and request a new quote before
                    continuing.
                  </p>
                )}
                <Breakdown item={quote.snapshot} />
                {!quote.configuration_changed && (
                  <Link to={`/checkout/${quote.id}`} className="underline">
                    Continue to checkout
                  </Link>
                )}{" "}
                <Link
                  to={`/availability/${quote.snapshot.listing_id}`}
                  className="underline"
                >
                  Check current availability and refresh the price
                </Link>
              </>
            ) : listing && resources ? (
              <>
                {resources.version === 0 || !resources.resources.length ? (
                  <p className="notice">
                    Inventory is not configured. No date availability or quote
                    can be confirmed yet.
                  </p>
                ) : (
                  <>
                    <p className="mb-5">
                      Timezone: {resources.timezone} · Prices can change until a
                      new quote is confirmed. Quotes do not reserve capacity.
                    </p>
                    <Form method="get" className="account-card account-form">
                      <label className="field">
                        Choose resource
                        <select
                          name="resource_id"
                          value={selected}
                          onChange={(e) => setSelected(e.target.value)}
                        >
                          {resources.resources.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Field
                        name="start"
                        label="Calendar first date"
                        type="date"
                        value={start}
                      />
                      <Field
                        name="days"
                        label="Days to show (1–100)"
                        type="number"
                        value={7}
                      />
                      <button>Show calendar</button>
                    </Form>
                    <div className="my-6 grid gap-3 md:grid-cols-3">
                      {calendar.map((d, i) => (
                        <article
                          key={i}
                          className="rounded-xl border bg-white p-4"
                        >
                          <p>{d.start}</p>
                          <strong>{d.state.replaceAll("_", " ")}</strong>
                          <p>{d.available_units} units free</p>
                          {d.total_minor && <p>PKR {rupees(d.total_minor)}</p>}
                        </article>
                      ))}
                    </div>
                    <Form
                      method="post"
                      key={selected}
                      className="account-card account-form"
                    >
                      <input type="hidden" name="csrf" value={csrf} />
                      <input
                        type="hidden"
                        name="resource_id"
                        value={selected}
                      />
                      <h2>Check a service range</h2>
                      <Field
                        name="start"
                        label={
                          listing.kind === "property"
                            ? "Check-in date"
                            : "Start time including timezone offset"
                        }
                        type={listing.kind === "property" ? "date" : "text"}
                        value={
                          option?.start ??
                          (listing.kind === "property" ? start : "")
                        }
                      />
                      <Field
                        name="end"
                        label={
                          listing.kind === "property"
                            ? "Check-out date (excluded)"
                            : "End time including timezone offset"
                        }
                        type={listing.kind === "property" ? "date" : "text"}
                        value={option?.end ?? ""}
                      />
                      <Field
                        name="quantity"
                        label={
                          listing.kind === "property"
                            ? "Rooms"
                            : listing.kind === "vehicle"
                              ? "Vehicles (1)"
                              : "Shared seats / private groups (1)"
                        }
                        type="number"
                        value={1}
                      />
                      <label className="field">
                        Promotion code (optional for quotes)
                        <input
                          name="promotion_code"
                          maxLength={32}
                          autoComplete="off"
                        />
                      </label>
                      <button name="intent" value="availability">
                        Check availability and price
                      </button>
                      <button name="intent" value="alternatives">
                        Find alternative dates
                      </button>
                      <button name="intent" value="quote">
                        Create five-minute quote (sign-in required)
                      </button>
                    </Form>
                    {result?.availability && (
                      <Breakdown item={result.availability} />
                    )}{" "}
                    {result?.alternatives && (
                      <section>
                        <h2 className="mt-6 text-xl">Available alternatives</h2>
                        {result.alternatives.length ? (
                          result.alternatives.map((a, i) => (
                            <Breakdown key={i} item={a} />
                          ))
                        ) : (
                          <p>No matching alternatives in the next 14 days.</p>
                        )}
                      </section>
                    )}
                  </>
                )}
              </>
            ) : null}
          </fieldset>
        )}
      </main>
    </div>
  );
}
