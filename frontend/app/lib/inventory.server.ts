import {
  data,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { ApiResponseError } from "./api-client";
import { serverClient, actionClient, apiFailure } from "./client.server";
import { readIdentityForm, publicOrigin, csrfCookie } from "./identity.server";
import { availabilityAfterLogin, validDay } from "./travel-search";
import { pakistanInstant, dateValue, tomorrowInPakistan } from "./local-time";
type S = components["schemas"];
type Config = S["ConfigInput"];
class InputError extends Error {}
function minor(v: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(v))
    throw new InputError("Enter a nonnegative amount with up to two decimals.");
  const [a, b = ""] = v.split(".");
  return (BigInt(a) * 100n + BigInt(b.padEnd(2, "0"))).toString();
}
const percent = (v: string) => Number(minor(v));
export async function loader({ request, params }: LoaderFunctionArgs) {
  const manage = new URL(request.url).pathname
    .toLowerCase()
    .startsWith("/inventory/");
  const client = serverClient(
    manage || params.quoteId ? request : undefined,
    10000,
  );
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
    } else if (params.id) {
      const id = params.id;
      if (manage) {
        config = (await client.inventoryConfig(id)).data;
        listing = config.listing;
      } else {
        [listing, resources] = await Promise.all([
          client.listing(id).then((r) => r.data),
          client.inventoryResources(id).then((r) => r.data),
        ]);
      }
      const resource = query.get("resource_id"),
        start = query.get("start");
      if (resource && start) {
        const params = new URLSearchParams({
          resource_id: resource,
          start,
          days: query.get("days") ?? "7",
        }).toString();
        calendar = (
          await (manage
            ? client.providerCalendar(id, params)
            : client.calendar(id, params))
        ).data;
      }
    }
  } catch (e) {
    status = e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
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
  const from = query.get("from") ?? "";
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
      start:
        query.get("start") ??
        (validDay(from)
          ? from
          : dateValue(pakistanInstant(from)) || tomorrowInPakistan()),
      days: query.get("days") ?? "7",
      from,
      to: query.get("to") ?? "",
      quantity: query.get("quantity") ?? "1",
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
  const isEditor = new URL(request.url).pathname
    .toLowerCase()
    .startsWith("/inventory/");
  if (!params.id || (intent === "configure") !== isEditor)
    return data(
      {
        error: "This action is unavailable here.",
        availability: null,
        alternatives: null,
      },
      { status: 400 },
    );
  if (intent === "sign-in") {
    const next = new URLSearchParams({
      listing: params.id,
      resource_id: v("resource_id"),
      from: pakistanInstant(v("start")),
      to: pakistanInstant(v("end")),
      quantity: v("quantity"),
    });
    if (!availabilityAfterLogin(next))
      return data(
        {
          error: "Choose a valid option, date range and quantity.",
          availability: null,
          alternatives: null,
        },
        { status: 422 },
      );
    return redirect("/login?" + next, 303);
  }
  try {
    if (intent === "configure") {
      const client = serverClient(request);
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
          throw new InputError(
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
        throw new InputError("Too many price rules.");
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
        throw new InputError("Too many departures.");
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
        throw new InputError("Too many blocks.");
      for (let i = 0; i < blocks; i++)
        payload.vehicle_blocks.push({
          id: v(`block_${i}_id`),
          start: v(`block_${i}_start`),
          end: v(`block_${i}_end`),
          active: !form.has(`block_${i}_remove`),
        });
      if (!old && listing.kind === "tour" && !payload.departures.length)
        throw new InputError("Add a departure to configure this tour.");
      await actionClient(request, form.get("csrf")).configureInventory(
        params.id,
        payload,
      );
      return redirect("/inventory/" + encodeURIComponent(params.id), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    const selection = {
      resource_id: v("resource_id"),
      start: pakistanInstant(v("start")),
      end: pakistanInstant(v("end")),
      quantity: Number(v("quantity")),
    };
    if (intent === "quote") {
      const promotion_code = v("promotion_code").trim();
      const { data: quote } = await actionClient(
        request,
        form.get("csrf"),
      ).createQuote(params.id, {
        ...selection,
        ...(promotion_code ? { promotion_code } : {}),
      });
      return redirect("/quotes/" + encodeURIComponent(quote.id));
    }
    if (intent !== "availability" && intent !== "alternatives")
      throw new InputError("Unknown action.");
    const client = serverClient();
    const availability =
      intent === "availability"
        ? (await client.availability(params.id, selection)).data
        : null;
    const alternatives =
      intent === "alternatives"
        ? (await client.alternatives(params.id, selection)).data
        : null;
    // Only reflect the public fields used to compute a result. A plain HTML
    // form post must show the chosen dates even without a hydrated client.
    return data({ error: null, availability, alternatives, selection });
  } catch (e) {
    const { status, code } =
      e instanceof InputError ? { status: 422, code: "INPUT" } : apiFailure(e);
    const error =
      e instanceof InputError
        ? e.message
        : code === "PROMOTION_UNAVAILABLE"
          ? "This promotion is unavailable for these dates, prices, or redemption limits."
          : code === "STAY_RESTRICTION"
            ? "This stay does not meet the configured minimum or maximum nights."
            : status === 409
              ? "Capacity or configuration changed, or another interval conflicts. Reload and check again."
              : status === 401
                ? isEditor
                  ? "Sign in again to update inventory."
                  : "Sign in again to request a quote."
                : status === 403
                  ? "Permission or security check failed."
                  : status === 429
                    ? "Too many requests. Try again in a moment."
                    : status >= 500
                      ? "Availability service unavailable. Please try again."
                      : isEditor
                        ? "Check resource ownership, dates, amounts and capacity. The complete update was rejected."
                        : "Check your dates and quantity. Select a future time for rentals and departures.";
    return data({ error, availability: null, alternatives: null }, { status });
  }
}
