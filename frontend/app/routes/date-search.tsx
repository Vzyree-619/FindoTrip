import {
  Form,
  Link,
  data,
  useLoaderData,
  useActionData,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { createApiClient } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";
import {
  publicOrigin,
  readIdentityForm,
  identityRequest,
} from "../lib/identity.server";
import type { components } from "../api/schema";
import { useFeedbackFocus } from "../lib/feedback-focus";

export const headers = () => ({ "Cache-Control": "no-store" });
export async function loader({ request }: LoaderFunctionArgs) {
  const kind = new URL(request.url).searchParams.get("kind") ?? "property";
  if (!["property", "vehicle", "tour"].includes(kind))
    throw new Response("Unknown service", { status: 422 });
  const client = createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
  });
  try {
    return data({
      kind,
      listings: (
        await client.catalog(
          new URLSearchParams({ kind, per_page: "20" }).toString(),
        )
      ).data.items,
      error: null,
    });
  } catch {
    return data(
      { kind, listings: [], error: "The catalog is unavailable." },
      { status: 503 },
    );
  }
}
export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data(
      { matches: [], error: "Security check failed." },
      { status: 403 },
    );
  try {
    const f = await readIdentityForm(request);
    const { response, body } = await identityRequest(
      request,
      "/api/v1/catalog/availability",
      "POST",
      {
        listing_ids: f.getAll("listing_ids"),
        start: f.get("start"),
        end: f.get("end"),
        quantity: Number(f.get("quantity")),
      },
      true,
    );
    if (!response.ok)
      return data(
        {
          matches: [],
          error:
            "Check the dates and quantities. Vehicle and tour times must include the service timezone offset.",
        },
        { status: response.status },
      );
    return data({
      matches: (body as components["schemas"]["SearchResponse"]).data,
      error: null,
    });
  } catch {
    return data(
      { matches: [], error: "Date search is unavailable." },
      { status: 503 },
    );
  }
}
export default function DateSearch() {
  const { kind, listings, error } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLDivElement>(result);
  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-6 py-12">
      <Link to="/catalog" className="underline">
        Back to catalog
      </Link>
      <h1 className="my-6 text-3xl font-semibold">Find configured dates</h1>
      <Form method="get" className="account-form">
        <label className="field">
          Service
          <select name="kind" defaultValue={kind}>
            <option value="property">Stays</option>
            <option value="vehicle">Vehicles</option>
            <option value="tour">Tours</option>
          </select>
        </label>
        <button>Choose service</button>
      </Form>
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <Form method="post" className="account-card account-form mt-6">
        <p>
          Checks the first 20 published listings in this category. Unconfigured
          or sold-out inventory is excluded. Results do not reserve capacity.
        </p>
        {listings.map((l) => (
          <input key={l.id} type="hidden" name="listing_ids" value={l.id} />
        ))}
        <label className="field">
          {kind === "property"
            ? "Check-in date"
            : "Range starts (include timezone offset, e.g. +05:00)"}
          <input
            name="start"
            type={kind === "property" ? "date" : "text"}
            required
          />
        </label>
        <label className="field">
          {kind === "property"
            ? "Check-out date (excluded)"
            : "Range ends (include timezone offset)"}
          <input
            name="end"
            type={kind === "property" ? "date" : "text"}
            required
          />
        </label>
        <label className="field">
          {kind === "property"
            ? "Rooms"
            : kind === "tour"
              ? "Shared seats / private groups"
              : "Vehicles"}
          <input
            name="quantity"
            type="number"
            defaultValue={1}
            min={1}
            max={1000}
            required
          />
        </label>
        <button>Check dates</button>
      </Form>
      {result?.error && (
        <div ref={feedback} tabIndex={-1} role="alert" className="notice mt-6">
          {result.error}
        </div>
      )}
      {result?.matches && !result.error && (
        <section className="mt-6">
          <div ref={feedback} tabIndex={-1} role="status">
            <h2 className="text-xl">
              {result.matches.length} matching listings in this batch
            </h2>
          </div>
          {result.matches.map((m) => (
            <article key={m.listing_id} className="account-card my-4">
              <Link className="underline" to={`/listings/${m.listing_id}`}>
                {listings.find((l) => l.id === m.listing_id)?.title ??
                  "View listing"}
              </Link>
              <p>
                {m.availability.available_units} units free · PKR{" "}
                {Number(m.availability.total_minor) / 100}
              </p>
              <Link className="underline" to={`/availability/${m.listing_id}`}>
                View calendar and request a quote
              </Link>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
