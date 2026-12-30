import {
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
} from "react-router";
import { useState } from "react";
import type { components } from "../api/schema";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { loader, action } from "../lib/inventory.server";
import { tomorrowInPakistan as tomorrow } from "../lib/local-time";
import { AvailabilityCalendar } from "../components/availability";
import styles from "../styles/availability.css?url";
export { loader, action };
export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Inventory and pricing · FindoTrip" }];
type S = components["schemas"];
const rupees = (minor: string) => String(Number(minor) / 100);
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
  const { listing, config, error, csrf, start, days, resource, calendar } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  return (
    <main id="main" tabIndex={-1} className="space-y-5">
      <h1>{listing?.title ?? "Inventory and pricing"}</h1>
      {(error || result?.error) && (
        <p ref={feedback} role="alert" tabIndex={-1} className="notice">
          {error || result?.error}
        </p>
      )}
      {busy && <p role="status">Checking…</p>}
      {config && !error && (
        <fieldset disabled={busy} className="border-0 p-0 space-y-5">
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
                    : (config.configuration?.departures ?? []).map((d) => ({
                        id: d.id,
                        label: d.start,
                      }))
              }
            />
            <Field name="start" label="First date" type="date" value={start} />
            <Field
              name="days"
              label="Days (1–100)"
              type="number"
              value={days}
            />
            <button>Show provider calendar</button>
          </Form>

          {calendar.length > 0 && <AvailabilityCalendar days={calendar} />}
        </fieldset>
      )}
    </main>
  );
}
