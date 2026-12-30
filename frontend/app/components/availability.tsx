import type { components } from "../api/schema";
import { localTime } from "../lib/local-time";
import { price } from "../lib/listing";
type Availability = components["schemas"]["Availability"];

export function rangeLabel(value: string) {
  return /^\d{4}-\d\d-\d\dT/.test(value) && Number.isFinite(Date.parse(value))
    ? localTime(value)
    : value;
}
export function AvailabilityCalendar({ days }: { days: Availability[] }) {
  return (
    <section className="calendar-preview">
      <div className="section-heading">
        <h2>Availability calendar</h2>
        <p>Prices for one unit</p>
      </div>
      <ol>
        {days.map((day, i) => (
          <li key={i} data-state={day.state}>
            <time dateTime={day.start}>{rangeLabel(day.start)}</time>
            <strong>{day.state.replaceAll("_", " ")}</strong>
            <span>{day.available_units} units free</span>
            {day.total_minor && (
              <span>
                {day.currency} {price(day.total_minor)}
              </span>
            )}
          </li>
        ))}
      </ol>
      <p>Check the full range for the total, including fees and tax.</p>
    </section>
  );
}
export function Breakdown({ item }: { item: Availability }) {
  return (
    <article className="account-card breakdown">
      <div className="section-heading">
        <h2>{item.state.replaceAll("_", " ")}</h2>
        {item.total_minor && (
          <strong>
            {item.currency} {price(item.total_minor)}
          </strong>
        )}
      </div>
      <p>
        {rangeLabel(item.start)} – {rangeLabel(item.end)} ·{" "}
        {item.available_units} units free
      </p>
      <p>
        {item.timezone} · Pricing version {item.configuration_version}
      </p>
      {item.promotion && (
        <p>
          Promotion {item.promotion.code} saves PKR{" "}
          {price(item.promotion.discount_minor)} on PKR{" "}
          {price(item.promotion.original_total_minor)}.
        </p>
      )}
      {item.lines.length > 0 && (
        <details>
          <summary>Price breakdown ({item.lines.length})</summary>
          {item.lines.map((line, i) => (
            <div key={i} className="price-line">
              <h3>
                {line.date} · {line.quantity} units
              </h3>
              <dl>
                {[
                  ["Base", line.base_minor],
                  ["After multiplier", line.multiplied_minor],
                  ["Discount", line.discount_minor],
                  ["Fee", line.fee_minor],
                  ["Tax", line.tax_minor],
                  ["Line total", line.total_minor],
                ].map(([label, amount]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {item.currency} {price(amount)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </details>
      )}
    </article>
  );
}
