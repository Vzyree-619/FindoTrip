import {
  data,
  Form,
  Link,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import type { components } from "../api/schema";
import { ApiResponseError } from "../lib/api-client";
import { serverClient } from "../lib/client.server";
import { canonicalLocation, catalogQuery } from "../lib/discovery";
import { publicOrigin } from "../lib/identity.server";
import {
  emptyListings,
  listingSearch,
  price,
  serviceLabel,
  services,
  type Listing,
} from "../lib/listing";
import { ListingDetail } from "../components/listing-detail";
import { Pagination } from "../components/pagination";
import { Arrow } from "../components/brand";
import panorama from "../assets/karakoram.svg";
import styles from "../styles/discovery.css?url";

export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader({ request, params }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const client = serverClient(undefined, 8000);
  const hostPage = url.pathname.toLowerCase().startsWith("/hosts/");
  let listing: Listing | null = null;
  let host: components["schemas"]["ProviderDto"] | null = null;
  let page = emptyListings;
  let error: string | null = null;
  let status = 200;
  const query = params.id && !hostPage ? {} : catalogQuery(url.searchParams);
  const filters =
    hostPage && params.id ? { ...query, provider_id: params.id } : query;
  try {
    if (params.id && !hostPage)
      listing = (await client.listing(params.id)).data;
    else {
      [host, page] = await Promise.all([
        hostPage && params.id
          ? client.provider(params.id).then((r) => r.data)
          : null,
        client.catalog(listingSearch(filters)).then((r) => r.data),
      ]);
    }
  } catch (e) {
    status =
      e instanceof ApiResponseError && e.status >= 400
        ? e.status
        : e instanceof RangeError
          ? 422
          : 503;
    error =
      status === 404
        ? "This listing or provider is unavailable."
        : status === 422
          ? "Check the search filters and page number."
          : "The listing service is unavailable. Please try again.";
  }
  return data(
    {
      listing,
      host,
      page,
      error,
      query,
      home: url.pathname === "/",
      origin: publicOrigin(),
    },
    { status, headers: headers() },
  );
}

export const meta: MetaFunction<typeof loader> = ({ data, location }) => {
  const listing = data?.listing;
  const host = data?.host;
  const name = listing
    ? `${listing.title} in ${listing.city}`
    : host
      ? `${host.display_name} · Travel provider`
      : data?.home
        ? "Stays, vehicle rentals and tours in Pakistan"
        : "Explore stays, vehicles and tours";
  const page = data?.page.page ?? 1;
  const title = name + (page > 1 ? " · Page " + page : "") + " · FindoTrip";
  const description = listing
    ? listing.description.replace(/\s+/g, " ").trim().slice(0, 160)
    : host
      ? `Explore published listings from ${host.display_name}. Check travel dates, prices and availability on FindoTrip.`
      : "Find places to stay, rent a vehicle or join a guided tour in Pakistan. Compare base rates and check availability for your travel dates.";
  if (data?.error || !data) return [{ title: "Listing search · FindoTrip" }];
  const image = listing?.media_ids[0];
  const target = canonicalLocation(location.pathname, location.search);
  const canonical = data.origin + target.path;
  // Report only the visible path to a published listing. Price, rating and
  // availability depend on the selected option and travel dates.
  const structured = listing
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "All listings",
            item: data.origin + "/catalog",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: listing.title,
            item: canonical,
          },
        ],
      }
    : data.home && target.path === "/" && !target.filtered
      ? {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "FindoTrip",
          url: canonical,
        }
      : null;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:type", content: "website" },
    { property: "og:description", content: description },
    { property: "og:url", content: canonical },
    ...(structured ? [{ "script:ld+json": structured }] : []),
    ...(image
      ? [
          {
            property: "og:image",
            content: `${data.origin}/api/v1/media/${image}`,
          },
        ]
      : []),
  ];
};

function Search({
  query,
  host,
}: {
  query: Record<string, string>;
  host: boolean;
}) {
  const busy = useNavigation().state === "loading";
  const advanced = !!(
    query.amenity ||
    query.min_price ||
    query.max_price ||
    Number(query.min_rating) ||
    query.featured === "true" ||
    (query.sort && query.sort !== "newest")
  );
  return (
    <Form
      method="get"
      role="search"
      action={host ? undefined : "/catalog"}
      key={JSON.stringify(query)}
      className="trip-search"
    >
      <div className="search-line">
        <label>
          Destination
          <input
            name="city"
            placeholder="City or town"
            defaultValue={query.city}
            maxLength={100}
          />
        </label>
        <label>
          Service
          <select name="kind" defaultValue={query.kind ?? ""}>
            <option value="">All services</option>
            {Object.entries(services).map(([kind, label]) => (
              <option key={kind} value={kind}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Keyword
          <input
            name="q"
            placeholder="Activity"
            defaultValue={query.q}
            maxLength={100}
          />
        </label>
        <button className="action" disabled={busy}>
          {busy ? "Searching…" : "Search"} <Arrow />
        </button>
      </div>
      <div className="filter-tools">
        <details open={advanced}>
          <summary>
            <svg
              aria-hidden="true"
              width="19"
              height="19"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <path d="M2 6h3m4 0h9M2 14h9m4 0h3" />
              <circle cx="7" cy="6" r="2" />
              <circle cx="13" cy="14" r="2" />
            </svg>
            More filters
          </summary>
          <div className="extra-filters">
            <label className="field">
              Facility
              <input
                name="amenity"
                defaultValue={query.amenity}
                maxLength={100}
                placeholder="Wi-Fi"
              />
            </label>
            <label className="field">
              Minimum base rate (PKR)
              <input
                name="min_price"
                inputMode="decimal"
                defaultValue={query.min_price}
              />
            </label>
            <label className="field">
              Maximum base rate (PKR)
              <input
                name="max_price"
                inputMode="decimal"
                defaultValue={query.max_price}
              />
            </label>
            <label className="field">
              Minimum rating
              <select name="min_rating" defaultValue={query.min_rating ?? "0"}>
                <option value="0">Any rating</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option value={n} key={n}>
                    {n} or higher
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Sort by
              <select name="sort" defaultValue={query.sort ?? "newest"}>
                <option value="newest">Newest first</option>
                <option value="price_asc">Lowest price</option>
                <option value="price_desc">Highest price</option>
                <option value="title">Title</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                name="featured"
                value="true"
                defaultChecked={query.featured === "true"}
              />{" "}
              Featured only
            </label>
            <button className="action" disabled={busy}>
              Apply filters
            </button>
          </div>
        </details>
        {Object.keys(query).length > 0 && (
          <Link to={host ? "?" : "/catalog"} className="text-link">
            Clear filters
          </Link>
        )}
      </div>
    </Form>
  );
}

function Cards({ items }: { items: Listing[] }) {
  return (
    <div className="travel-grid">
      {items.map((item, i) => (
        <article className="travel-card" key={item.id}>
          <Link to={`/listings/${item.id}`}>
            <div className="travel-picture">
              {item.media_ids[0] && (
                <img
                  width="340"
                  height="200"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                  alt=""
                  src={`/api/v1/media/${item.media_ids[0]}?variant=card`}
                />
              )}
              {item.featured && <strong>Featured</strong>}
            </div>
            <div className="travel-caption">
              <p>
                {serviceLabel(item.kind)} · {item.city}
              </p>
              {item.rating_count > 0 && (
                <span>
                  {item.rating}/5 ({item.rating_count})
                </span>
              )}
            </div>
            <h3>{item.title}</h3>
          </Link>
          <p className="line-clamp-2">{item.description}</p>
          <p className="base-price">
            <strong>
              {item.currency} {price(item.rate_minor)}
            </strong>{" "}
            base rate
          </p>
        </article>
      ))}
    </div>
  );
}

export default function Explore() {
  const { listing, host, page, error, query, home } =
    useLoaderData<typeof loader>();
  return (
    <main id="main" tabIndex={-1} className="discover">
      {listing ? (
        <div className="page-width">
          <Link className="back-link" to="/catalog">
            All listings
          </Link>
          <ListingDetail l={listing} />
        </div>
      ) : (
        <>
          <div className="page-width">
            {home ? (
              <section className="travel-hero">
                <img src={panorama} width="1000" height="420" alt="" />
                <div>
                  <p className="eyebrow">Travel in Pakistan</p>
                  <h1>Where will you go?</h1>
                  <p>Find stays, vehicles and tours across Pakistan.</p>
                </div>
              </section>
            ) : (
              <div className="discovery-heading">
                <p className="eyebrow">
                  {host ? "Travel provider" : "Travel in Pakistan"}
                </p>
                <h1>{host?.display_name ?? "Explore the catalog"}</h1>
                {host && (
                  <p>
                    {host.capabilities
                      .map((c) => c.replaceAll("_", " "))
                      .join(" · ")}
                  </p>
                )}
              </div>
            )}
            <Search query={query} host={!!host} />
            {error ? (
              <div role="alert" className="notice">
                {error}{" "}
                <Link className="underline" to="/catalog">
                  Back to catalog
                </Link>
              </div>
            ) : (
              <section className="discovery-results">
                <div className="section-heading">
                  <h2>
                    {home
                      ? "Explore the latest"
                      : `${page.total} ${page.total === 1 ? "listing" : "listings"}`}
                  </h2>
                  <Link className="text-link" to="/date-search">
                    Search by date <Arrow />
                  </Link>
                </div>
                {page.items.length ? (
                  <>
                    <p className="section-note">
                      Base rates shown. Check dates for availability and a full
                      quote.
                    </p>
                    <Cards items={page.items} />
                    <Pagination page={page} query={query} />
                  </>
                ) : (
                  <div className="account-card empty-state">
                    <h3>No matching listings</h3>
                    <p>
                      Try a different destination or service. New listings
                      appear after approval.
                    </p>
                    <Link to="/catalog" className="text-link">
                      Browse all listings <Arrow />
                    </Link>
                  </div>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </main>
  );
}
