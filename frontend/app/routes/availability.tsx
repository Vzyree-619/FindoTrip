import {
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
  type MetaFunction,
} from "react-router";
import { useViewer } from "../root";
import { useState } from "react";
import {
  AvailabilityCalendar,
  Breakdown,
  rangeLabel,
} from "../components/availability";
import { Arrow } from "../components/brand";
import { loader, action } from "../lib/inventory.server";
import { localTime, pakistanInput, pakistanInstant } from "../lib/local-time";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { serviceLabel } from "../lib/listing";
import styles from "../styles/availability.css?url";

export { loader, action };
export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (data?.quote) return [{ title: "Your price quote · FindoTrip" }];
  const listing = data?.listing;
  return listing
    ? [
        { title: listing.title + " availability and prices · FindoTrip" },
        {
          name: "description",
          content: `Check dates and compare prices for ${listing.title} in ${listing.city}. View availability and request a price quote.`,
        },
      ]
    : [{ title: "Availability and pricing · FindoTrip" }];
};

function ChooseDates() {
  const {
    listing,
    resources,
    calendar,
    csrf,
    start,
    days,
    resource,
    from,
    to,
    quantity,
  } = useLoaderData<typeof loader>();
  const viewer = useViewer();
  const response = useActionData<typeof action>();
  const [dismissed, setDismissed] = useState<typeof response>();
  const result = dismissed === response ? undefined : response;
  const submitted = result && "selection" in result ? result.selection : null;
  const initialResource = submitted?.resource_id ?? resource;
  const feedback = useFeedbackFocus<HTMLDivElement>(result);
  const busy = useNavigation().state !== "idle";
  const options = resources?.resources ?? [];
  const [selected, setSelected] = useState(() =>
    options.some((r) => r.id === initialResource)
      ? initialResource
      : (options[0]?.id ?? ""),
  );
  const [dates, setDates] = useState(() =>
    submitted
      ? {
          from: submitted.start,
          to: submitted.end,
          quantity: String(submitted.quantity),
        }
      : { from, to, quantity },
  );
  const option = options.find((r) => r.id === selected);
  if (!listing || !resources) return null;
  if (!resources.version || !option)
    return (
      <div className="account-card empty-state">
        <h2>Dates unavailable</h2>
        <p>
          The provider has no bookable dates here yet. Choose another listing to
          check availability.
        </p>
        <Link className="text-link" to={"/date-search?kind=" + listing.kind}>
          Check other listings <Arrow />
        </Link>
      </div>
    );
  const stay = listing.kind === "property";
  const vehicle = listing.kind === "vehicle";
  const privateTour = option.unit === "group";
  const label = stay ? "Room" : vehicle ? "Vehicle" : "Departure";
  const alternative = result?.alternatives;
  const current =
    result?.availability?.resource_id === selected ? result.availability : null;
  return (
    <>
      <p className="time-note">
        Service timezone · {resources.timezone}. Quotes do not reserve capacity.
      </p>
      {resource && !options.some((o) => o.id === resource) && (
        <p role="status" className="notice">
          The original option is unavailable. Check the selected{" "}
          {label.toLowerCase()} before requesting a quote.
        </p>
      )}
      <fieldset disabled={busy} className="availability-panels">
        <section className="account-card">
          <h2>Explore the calendar</h2>
          <Form method="get" className="account-form">
            {Object.entries(dates).map(([name, value]) =>
              value ? (
                <input type="hidden" key={name} name={name} value={value} />
              ) : null,
            )}
            <label className="field">
              Choose {label.toLowerCase()}
              <select
                name="resource_id"
                value={selected}
                onChange={(event) => {
                  const value = event.target.value;
                  if (options.find((o) => o.id === value)?.unit === "group")
                    setDates({ ...dates, quantity: "1" });
                  setDismissed(response);
                  setSelected(value);
                }}
              >
                {options.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.start
                      ? rangeLabel(r.start) +
                        (r.unit === "group" ? " · Private group" : " · Shared")
                      : r.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="paired-fields">
              <label className="field">
                First date
                <input name="start" type="date" defaultValue={start} required />
              </label>
              <label className="field">
                Days (1–100)
                <input
                  name="days"
                  type="number"
                  min={1}
                  max={100}
                  defaultValue={days}
                  required
                />
              </label>
            </div>
            <button disabled={busy}>Show calendar</button>
          </Form>
          {calendar.length > 0 && resource === selected ? (
            <AvailabilityCalendar days={calendar} />
          ) : (
            <p className="time-note">
              Choose a {label.toLowerCase()} and show the calendar to see
              individual dates.
            </p>
          )}
        </section>
        <section className="account-card service-range">
          <h2>Check price and availability</h2>
          <p>
            {label} · {option.start ? rangeLabel(option.start) : option.label}
          </p>
          {stay && resources.min_stay && resources.max_stay && (
            <p className="time-note">
              Stay{" "}
              {resources.min_stay === resources.max_stay
                ? resources.min_stay
                : resources.min_stay + "–" + resources.max_stay}{" "}
              {resources.max_stay === 1 ? "night" : "nights"}.
            </p>
          )}
          <Form
            method="post"
            key={selected}
            className="account-form"
            onChange={() => setDismissed(response)}
          >
            <input type="hidden" name="csrf" value={csrf} />
            <input type="hidden" name="resource_id" value={selected} />
            {stay || vehicle ? (
              <div
                className={stay ? "paired-fields" : "account-form timed-fields"}
              >
                <label className="field">
                  {stay ? "Check-in date" : "Pickup (PKT)"}
                  <input
                    name="start"
                    type={stay ? "date" : "datetime-local"}
                    onChange={(e) =>
                      setDates({ ...dates, from: e.target.value })
                    }
                    defaultValue={
                      stay
                        ? dates.from || start
                        : pakistanInput(pakistanInstant(dates.from))
                    }
                    step={1}
                    required
                  />
                </label>
                <label className="field">
                  {stay ? "Check-out date (excluded)" : "Return (PKT)"}
                  <input
                    name="end"
                    type={stay ? "date" : "datetime-local"}
                    onChange={(e) => setDates({ ...dates, to: e.target.value })}
                    defaultValue={
                      stay ? dates.to : pakistanInput(pakistanInstant(dates.to))
                    }
                    step={1}
                    required
                  />
                </label>
              </div>
            ) : (
              <>
                <input type="hidden" name="start" value={option.start ?? ""} />
                <input type="hidden" name="end" value={option.end ?? ""} />
                <p>
                  Ends{" "}
                  {option.end
                    ? rangeLabel(option.end)
                    : "at the scheduled time"}
                  .
                </p>
              </>
            )}
            <div className="paired-fields">
              <label className="field">
                {stay
                  ? "Rooms"
                  : vehicle
                    ? "Vehicles"
                    : privateTour
                      ? "Private groups"
                      : "Seats"}
                <input
                  name="quantity"
                  type="number"
                  defaultValue={privateTour || vehicle ? "1" : dates.quantity}
                  readOnly={vehicle || privateTour}
                  onChange={(e) =>
                    setDates({ ...dates, quantity: e.target.value })
                  }
                  min={1}
                  max={vehicle || privateTour ? 1 : 1000}
                  required
                />
              </label>
              {viewer && (
                <label className="field">
                  Promotion code (optional for quotes)
                  <input
                    name="promotion_code"
                    maxLength={32}
                    autoComplete="off"
                  />
                </label>
              )}
            </div>
            {privateTour && <p>One group reserves this entire departure.</p>}
            <button
              name="intent"
              value="availability"
              className="secondary"
              disabled={busy}
            >
              Check availability and price
            </button>
            <button
              name="intent"
              value="alternatives"
              className="secondary"
              disabled={busy}
            >
              Find alternative dates
            </button>
            <button
              name="intent"
              value={viewer ? "quote" : "sign-in"}
              disabled={busy}
            >
              {viewer
                ? "Create five-minute quote"
                : "Sign in for a price quote"}
            </button>
          </Form>
        </section>
      </fieldset>
      {busy && <p role="status">Checking…</p>}
      {result && (
        <div
          ref={feedback}
          role={result.error ? "alert" : "status"}
          tabIndex={-1}
          className={result.error ? "notice" : "availability-result"}
        >
          {result.error}
          {current && <Breakdown item={current} />}
          {alternative && (
            <section>
              <h2>Available alternatives</h2>
              {alternative.length === 0 && (
                <p>No matching alternatives in the next 14 days.</p>
              )}
              {alternative.map((item, i) => (
                <div key={i}>
                  <Breakdown item={item} />
                  <Link
                    className="text-link"
                    to={
                      "?" +
                      new URLSearchParams({
                        resource_id: item.resource_id,
                        from: item.start,
                        to: item.end,
                        quantity: String(item.quantity),
                      })
                    }
                  >
                    Use these dates <Arrow />
                  </Link>
                </div>
              ))}
            </section>
          )}
        </div>
      )}
    </>
  );
}

export default function AvailabilityPage() {
  const { listing, quote, error, resource, from, to, quantity, start, days } =
    useLoaderData<typeof loader>();
  return (
    <main id="main" tabIndex={-1} className="availability-page page-width">
      {listing && (
        <Link className="text-link" to={"/listings/" + listing.id}>
          <Arrow back />
          {serviceLabel(listing.kind)} in {listing.city}
        </Link>
      )}
      <h1>
        {quote
          ? "Your price quote"
          : (listing?.title ?? "Availability and pricing")}
      </h1>
      {error ? (
        <div role="alert" className="notice">
          {error}{" "}
          {listing ? (
            <Link className="underline" to={"/availability/" + listing.id}>
              Reset calendar
            </Link>
          ) : (
            <Link to="/catalog" className="underline">
              Explore listings
            </Link>
          )}
        </div>
      ) : quote ? (
        <div className="quote-detail space-y-5">
          <p>
            Expires{" "}
            <time dateTime={quote.expires_at}>
              {localTime(quote.expires_at)}
            </time>
            . You reserve capacity at checkout.
          </p>
          {quote.configuration_changed && (
            <p role="status" className="notice">
              Pricing or inventory settings changed since this quote. Check
              current availability and request a new quote before continuing.
            </p>
          )}
          <Breakdown item={quote.snapshot} />
          <div className="wrap-actions">
            {!quote.configuration_changed && (
              <Link to={"/checkout/" + quote.id} className="action">
                Continue to checkout <Arrow />
              </Link>
            )}
            <Link
              to={"/availability/" + quote.snapshot.listing_id}
              className="text-link"
            >
              Check current availability and refresh the price
            </Link>
          </div>
        </div>
      ) : (
        <ChooseDates
          key={JSON.stringify([
            listing?.id,
            resource,
            from,
            to,
            quantity,
            start,
            days,
          ])}
        />
      )}
    </main>
  );
}
