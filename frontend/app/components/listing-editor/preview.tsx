import { type Listing, price, serviceLabel } from "../../lib/listing";
import { type ListingKind, listingAmount } from "../../lib/listing-form";
import { SymbolIcon } from "../symbol";
import { detailsTitles, termsTitles } from "./service-fields";

export function previewValues(listing: Listing | null) {
  return {
    title: listing?.title ?? "",
    city: listing?.city ?? "",
    country: listing?.country ?? "Pakistan",
    rate: listing ? price(listing.rate_minor).replaceAll(",", "") : "",
    pricing_unit: listing?.vehicle?.pricing_unit ?? "day",
    departure_policy: listing?.tour?.departure_policy ?? "shared",
  };
}
type Values = ReturnType<typeof previewValues>;
function amount(rate: string) {
  if (!rate.trim()) return "Add your base rate";
  try {
    return "PKR " + price(listingAmount(rate.trim()));
  } catch {
    return "Check the base rate";
  }
}
export function DraftPreview({
  values,
  kind,
  cover,
  photos,
}: {
  values: Values;
  kind: ListingKind;
  cover: string;
  photos: number;
}) {
  const formatted = amount(values.rate);
  const unit =
    kind === "tour"
      ? values.departure_policy === "private"
        ? "group"
        : "person"
      : kind === "vehicle"
        ? values.pricing_unit
        : "night";
  const sections = [
    ["basics", "Listing essentials"],
    ["service", detailsTitles[kind]],
    ["terms", termsTitles[kind]],
    ["photos", kind === "vehicle" ? "Photos and credential" : "Listing photos"],
  ];
  return (
    <aside className="draft-aside" aria-label="Listing preview and navigation">
      <div className="draft-aside-inner">
        <div className="draft-preview account-card">
          <div className="draft-picture">
            {cover ? (
              <img
                width={340}
                height={200}
                src={`/api/v1/media/${encodeURIComponent(cover)}?variant=thumbnail`}
                alt="Selected cover"
              />
            ) : (
              <a href="#photos" className="draft-placeholder">
                <SymbolIcon name={kind} size={32} />
                Choose a cover photo
              </a>
            )}
            {!!photos && (
              <span>
                {photos} {photos === 1 ? "photo" : "photos"}
              </span>
            )}
          </div>
          <div className="draft-caption">
            <span>{serviceLabel(kind)} preview</span>
            <strong dir="auto">
              {values.title.trim() || "Your listing title"}
            </strong>
            <p dir="auto">
              {[values.city.trim() || "City", values.country.trim()]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p>
              <b>{formatted}</b>
              {formatted.startsWith("PKR") ? " / " + unit : ""}
            </p>
          </div>
        </div>
        <nav aria-label="Listing sections" className="draft-nav">
          {sections.map(([id, title], i) => (
            <a key={id} href={"#" + id}>
              <span aria-hidden="true">0{i + 1}</span>
              {title}
            </a>
          ))}
        </nav>
      </div>
    </aside>
  );
}
