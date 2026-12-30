import { Link } from "react-router";
import { price, serviceLabel, type Listing } from "../lib/listing";

export function ListingDetail({
  l,
  embedded = false,
}: {
  l: Listing;
  embedded?: boolean;
}) {
  return (
    <div className={embedded ? "listing-preview" : "listing-detail"}>
      <p className="eyebrow">
        {serviceLabel(l.kind)} · {l.city}, {l.country}
      </p>
      {!embedded && <h1>{l.title}</h1>}
      {l.media_ids.length > 0 && (
        <div className="listing-gallery">
          {l.media_ids.map((id, index) => (
            <a href={`/api/v1/media/${id}`} key={id}>
              <img
                src={`/api/v1/media/${id}${embedded || index > 0 ? "?variant=thumbnail" : ""}`}
                loading={!embedded && index === 0 ? "eager" : "lazy"}
                fetchPriority={!embedded && index === 0 ? "high" : undefined}
                alt={`${l.title}, photo ${index + 1}`}
                width="800"
                height="520"
              />
            </a>
          ))}
        </div>
      )}
      <div className="listing-body">
        <div className="listing-facts">
          <p className="whitespace-pre-wrap">{l.description}</p>
          <p>
            <strong>Facilities</strong>{" "}
            {l.amenities.join(", ") || "None specified"}
          </p>
          <ServiceFacts l={l} />
        </div>
        {!embedded && (
          <aside className="account-card listing-quote">
            <p>
              <strong>
                {l.currency} {price(l.rate_minor)}
              </strong>{" "}
              base rate
            </p>
            <p>Choose your dates to see availability and a complete quote.</p>
            <Link className="action" to={`/availability/${l.id}`}>
              Check dates and get a quote
            </Link>
            <Link className="underline" to={`/listings/${l.id}/reviews`}>
              {l.rating_count
                ? `${l.rating}/5 · ${l.rating_count} reviews`
                : "Guest reviews"}{" "}
              and favorites
            </Link>
            <Link className="underline" to={`/hosts/${l.owner_id}`}>
              View provider profile
            </Link>
          </aside>
        )}
        {embedded && (
          <p>
            {l.currency} {price(l.rate_minor)} base rate
          </p>
        )}
      </div>
    </div>
  );
}

function ServiceFacts({ l }: { l: Listing }) {
  return (
    <>
      {l.property && (
        <section className="account-card">
          <h2>{l.property.property_type}</h2>
          <p>{l.property.address}</p>
          <p>
            Check-in {l.property.check_in} · Check-out {l.property.check_out}
          </p>
          <p>{l.property.house_rules}</p>
          <p>{l.property.cancellation_policy}</p>
          {l.property.rooms.map((r) => (
            <div key={r.id} className="mt-4">
              <h3 className="font-semibold">{r.name}</h3>
              <p>
                {r.capacity} guests · {r.units} rooms · {r.beds}
              </p>
              <p>
                {l.currency} {price(r.rate_minor)} room base rate
              </p>
            </div>
          ))}
        </section>
      )}
      {l.vehicle && (
        <section className="account-card">
          <h2>
            {l.vehicle.make} {l.vehicle.model}
          </h2>
          <p>
            {l.vehicle.year} · {l.vehicle.seats} seats ·{" "}
            {l.vehicle.transmission} · {l.vehicle.fuel} · per{" "}
            {l.vehicle.pricing_unit}
          </p>
          <p>{l.vehicle.driver_policy}</p>
          <p>{l.vehicle.insurance_policy}</p>
          <p>{l.vehicle.license_requirement}</p>
          <p>
            Deposit: {l.currency} {price(l.vehicle.deposit_minor)}
          </p>
        </section>
      )}
      {l.tour && (
        <section className="account-card">
          <h2>Your tour</h2>
          <p>
            {l.tour.duration_minutes} minutes · {l.tour.capacity} guests ·{" "}
            {l.tour.departure_policy}
          </p>
          <p>Languages: {l.tour.languages.join(", ")}</p>
          <ol className="list-inside list-decimal">
            {l.tour.itinerary.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ol>
          <p>Included: {l.tour.inclusions.join(", ") || "None specified"}</p>
          <p>Excluded: {l.tour.exclusions.join(", ") || "None specified"}</p>
          <p>{l.tour.requirements}</p>
          <p>Meeting point: {l.tour.meeting_point}</p>
        </section>
      )}
    </>
  );
}
