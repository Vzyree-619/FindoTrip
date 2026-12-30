import type { components } from "../api/schema";
export type Listing = components["schemas"]["ListingDto"];
export const emptyListings: components["schemas"]["ListingsPage"] = {
  items: [],
  total: 0,
  page: 1,
  per_page: 12,
  has_more: false,
};

export const services = {
  property: "Stays",
  vehicle: "Vehicles",
  tour: "Tours",
} as const;
export function serviceLabel(kind: string) {
  return kind === "property"
    ? "Stay"
    : kind === "tour"
      ? "Tour"
      : kind === "vehicle"
        ? "Vehicle"
        : kind;
}

export function cents(value: string) {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) {
    throw new RangeError(
      "Enter a valid base rate with at most two decimal places.",
    );
  }
  const [whole, fraction = ""] = value.split(".");
  return (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))).toString();
}

const format = new Intl.NumberFormat("en-PK");
export function price(minor: string) {
  const value = BigInt(minor);
  const absolute = value < 0n ? -value : value;
  return `${value < 0n ? "−" : ""}${format.format(absolute / 100n)}.${String(absolute % 100n).padStart(2, "0")}`;
}

export function listingSearch(query: Record<string, string>) {
  const filters = new URLSearchParams();
  for (const [field, value] of Object.entries(query)) {
    if (value)
      filters.set(
        field,
        field === "min_price" || field === "max_price" ? cents(value) : value,
      );
  }
  return filters.toString();
}
