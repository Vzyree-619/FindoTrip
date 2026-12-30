import {
  Form,
  Link,
  data,
  redirect,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import { Arrow } from "../components/brand";
import { Pagination } from "../components/pagination";
import { ApiResponseError } from "../lib/api-client";
import { serverClient } from "../lib/client.server";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { publicOrigin, readIdentityForm } from "../lib/identity.server";
import { travelRange, validQuantity } from "../lib/travel-search";
import { price, services } from "../lib/listing";
import { localTime, pakistanInstant, pakistanInput } from "../lib/local-time";
import styles from "../styles/availability.css?url";

export const meta = () => [
  { title: "Search by travel date · FindoTrip" },
  {
    name: "description",
    content:
      "Check dates, capacity and full prices for stays, vehicle rentals and guided tours across Pakistan.",
  },
];
export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });

const batch = 20;
function fieldTime(input: string, stay: boolean) {
  if (stay || !input) return input;
  return pakistanInput(pakistanInstant(input));
}

export async function loader({ request }: LoaderFunctionArgs) {
  const q = new URL(request.url).searchParams;
  const kind = q.get("kind") ?? "property";
  const stay = kind === "property";
  const timed = kind === "vehicle" || kind === "tour";
  const city = q.get("city")?.trim() ?? "";
  const start = q.get("start") ?? "";
  const end = q.get("end") ?? "";
  const quantity = q.get("quantity") ?? "1";
  const page = q.get("page") ?? "1";
  const state = {
    kind,
    city,
    quantity,
    start: fieldTime(start, stay),
    end: fieldTime(end, stay),
  };
  const fail = (status: number, error: string) =>
    data({ state, error, result: null }, { status, headers: headers() });
  if (
    (!stay && !timed) ||
    !/^[1-9]\d{0,4}$/.test(page) ||
    Number(page) > 10000 ||
    city.length > 100 ||
    ["kind", "city", "quantity", "start", "end", "page"].some(
      (key) => q.getAll(key).length > 1,
    )
  )
    return fail(422, "Check the service, destination and page number.");
  if (!start && !end && !q.has("quantity"))
    return data({ state, error: null, result: null }, { headers: headers() });
  const range = travelRange(kind, start, end);
  if (!range)
    return fail(
      422,
      "Choose a start before the end. Stays and rentals can cover up to 90 days.",
    );
  if (!validQuantity(quantity) || (kind === "vehicle" && quantity !== "1"))
    return fail(
      422,
      kind === "vehicle"
        ? "Check one vehicle at a time."
        : "Choose a quantity between 1 and 1,000.",
    );
  const { from, to } = range;
  const client = serverClient(undefined, 10000);
  try {
    const filters = new URLSearchParams({
      kind,
      page,
      per_page: String(batch),
    });
    if (city) filters.set("city", city);
    const { data: candidates } = await client.catalog(filters.toString());
    const ids = candidates.items.map((l) => l.id);
    const matches = ids.length
      ? (
          await client.searchAvailability({
            listing_ids: ids,
            start: from,
            end: to,
            quantity: Number(quantity),
          })
        ).data
      : [];
    const rows = matches.flatMap(({ listing_id, availability, unit }) => {
      const listing = candidates.items.find((l) => l.id === listing_id);
      if (!listing) return [];
      const query = new URLSearchParams({
        resource_id: availability.resource_id,
        from: availability.start,
        to: availability.end,
        quantity: String(availability.quantity),
      });
      return [
        {
          id: listing.id,
          title: listing.title,
          city: listing.city,
          image: listing.media_ids[0],
          amount: availability.total_minor,
          currency: availability.currency,
          start: availability.start,
          end: availability.end,
          units: availability.available_units,
          unit,
          href: "/availability/" + listing.id + "?" + query,
        },
      ];
    });
    const result = {
      rows,
      page: candidates.page,
      total: candidates.total,
      has_more: candidates.has_more,
      checked: ids.length,
    };
    return data({ state, error: null, result }, { headers: headers() });
  } catch (e) {
    if (e instanceof ApiResponseError && e.status === 422)
      return fail(
        422,
        "Check your dates and quantities. Choose future travel dates within the booking window.",
      );
    return fail(
      503,
      "Availability is temporarily unavailable. Please try again.",
    );
  }
}

// Old forms posted a list of IDs. Rebuild the candidates from the public
// catalog on redirect, so stale or tampered IDs never determine search scope.
export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    throw new Response("Invalid origin", { status: 403 });
  const query = new URL(request.url).searchParams;
  let fields;
  try {
    fields = await readIdentityForm(request);
  } catch {
    throw new Response("Invalid form", { status: 413 });
  }
  const next = new URLSearchParams({ kind: query.get("kind") ?? "property" });
  for (const name of ["start", "end", "quantity"])
    next.set(name, fields.get(name) ?? "");
  return redirect("/date-search?" + next, 303);
}

export default function DateSearch() {
  const { state, result, error } = useLoaderData<typeof loader>();
  const { kind, city, start, end, quantity } = state;
  const stay = kind === "property";
  const busy = useNavigation().state !== "idle";
  const feedback = useFeedbackFocus<HTMLDivElement>(error || result);
  return (
    <main id="main" tabIndex={-1} className="date-discovery page-width">
      <Link className="text-link" to="/catalog">
        <Arrow back /> Back to catalog
      </Link>
      <h1>Search by travel date</h1>
      <nav className="service-tabs" aria-label="Type of trip">
        {Object.entries(services).map(([key, title]) => (
          <Link
            key={key}
            to={
              "?" +
              new URLSearchParams({ kind: key, ...(city ? { city } : {}) })
            }
            aria-current={kind === key ? "page" : undefined}
          >
            {title}
          </Link>
        ))}
      </nav>
      <Form
        method="get"
        key={JSON.stringify(state)}
        className="account-card travel-dates"
        role="search"
      >
        <input type="hidden" name="kind" value={kind} />
        <label className="field">
          Destination
          <input
            name="city"
            placeholder="Any city"
            defaultValue={city}
            maxLength={100}
          />
        </label>
        <label className="field">
          {stay ? "Check-in date" : "From (PKT)"}
          <input
            name="start"
            type={stay ? "date" : "datetime-local"}
            step={1}
            defaultValue={start}
            required
          />
        </label>
        <label className="field">
          {stay ? "Check-out date" : "Until (PKT)"}
          <input
            name="end"
            type={stay ? "date" : "datetime-local"}
            step={1}
            defaultValue={end}
            required
          />
        </label>
        {kind === "vehicle" ? (
          <input type="hidden" name="quantity" value="1" />
        ) : (
          <label className="field">
            {stay ? "Rooms" : "Seats or groups"}
            <input
              name="quantity"
              type="number"
              defaultValue={quantity}
              min="1"
              max="1000"
              required
            />
          </label>
        )}
        <button className="action" disabled={busy}>
          {busy ? "Checking…" : "Check dates"} <Arrow />
        </button>
        <p>
          {stay
            ? "Check-out day is excluded from your stay."
            : kind === "vehicle"
              ? "Rentals use Pakistan time. Check one vehicle at a time."
              : "Tours must fit within the selected period in Pakistan time. Choose one group for a private departure."}{" "}
          Availability can change until checkout.
        </p>
      </Form>
      {error && (
        <div ref={feedback} role="alert" tabIndex={-1} className="notice">
          {error}{" "}
          <Link to="/date-search" className="underline">
            Reset search
          </Link>
        </div>
      )}
      {result && (
        <section>
          <div
            ref={feedback}
            tabIndex={-1}
            role="status"
            className="date-summary"
          >
            <h2>
              {result.rows.length
                ? result.rows.length + " available on this page"
                : "No available listings on this page"}
            </h2>
            <p>
              {result.total ? (
                <>
                  Page {result.page} · Checked {result.checked} of{" "}
                  {result.total} published{" "}
                  {result.total === 1 ? "listing" : "listings"}.{" "}
                </>
              ) : (
                "No published listings match this destination. "
              )}
              {result.has_more
                ? "Continue to the next page to check more listings."
                : !result.rows.length
                  ? "Try other dates or a nearby city."
                  : ""}
            </p>
          </div>
          <div className="date-cards">
            {result.rows.map((row) => (
              <article key={row.id} className="account-card date-match">
                {row.image && (
                  <img
                    width="340"
                    height="200"
                    src={"/api/v1/media/" + row.image + "?variant=card"}
                    alt=""
                    loading="lazy"
                  />
                )}
                <div>
                  <p>
                    {row.city} · {row.units}{" "}
                    {row.unit === "group" ? "private group" : row.unit}
                    {row.units === 1 ? "" : "s"} available
                  </p>
                  <h3>
                    <Link to={"/listings/" + row.id}>{row.title}</Link>
                  </h3>
                  <p>
                    {stay ? row.start : localTime(row.start)} –{" "}
                    {stay ? row.end : localTime(row.end)}
                  </p>
                  {row.amount && (
                    <strong>
                      {row.currency} {price(row.amount)} total
                    </strong>
                  )}
                  <Link className="text-link" to={row.href}>
                    Check price and get a quote <Arrow />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <Pagination page={result} query={state} />
        </section>
      )}
      {!error && !result && (
        <section className="date-summary">
          <h2>Compare prices for your whole trip</h2>
          <p>
            Choose your dates to check up to 20 listings per page. Each result
            includes an available option and its full price for the quantity you
            select.
          </p>
        </section>
      )}
    </main>
  );
}
