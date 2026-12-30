const catalogFields = [
  "q",
  "city",
  "kind",
  "sort",
  "min_rating",
  "featured",
  "amenity",
  "min_price",
  "max_price",
  "provider_id",
  "currency",
  "page",
  "per_page",
] as const;

export function catalogQuery(params: URLSearchParams) {
  const query: Record<string, string> = {};
  for (const key of catalogFields) {
    const value = params.get(key)?.trim();
    if (value) query[key] = value;
  }
  return query;
}

const searches: Record<string, string[]> = {
  "/currency": ["amount", "currency"],
  "/weather": ["city", "q", "point"],
  "/date-search": ["kind", "start", "end", "city", "quantity", "page"],
  "/availability": ["resource_id", "start", "days", "from", "to", "quantity"],
  "/contact": ["category"],
};

// Retain opaque resource IDs. Normalize only the route's static segments.
export function canonicalLocation(pathname: string, search: string) {
  const segments = pathname.replace(/\/+$/, "").split("/");
  const section = "/" + segments[1]?.toLowerCase();
  const idRoute = ["/listings", "/hosts", "/availability"].includes(section);
  const path =
    segments
      .map((part, index) =>
        idRoute && index === 2 ? part : part.toLowerCase(),
      )
      .join("/") || "/";
  const params = new URLSearchParams(search);
  const page = params.get("page");
  const catalog =
    section === "/catalog" || section === "/hosts" || path === "/";
  const paged =
    (catalog || path === "/careers") &&
    page &&
    /^(?:[1-9]\d{0,3}|10000)$/.test(page) &&
    params.getAll("page").length === 1;
  const fields = catalog ? catalogFields : (searches[section] ?? []);
  const filtered =
    fields.some((key) => params.has(key) && !(key === "page" && paged)) ||
    (path === "/careers" && params.has("page") && !paged);
  // Ordinary pagination has distinct content. Ignore advertising/tracking
  // parameters in canonical and Open Graph URLs without deindexing the page.
  return {
    path: path + (!filtered && paged && page !== "1" ? "?page=" + page : ""),
    filtered,
  };
}
