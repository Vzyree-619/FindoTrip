import {
  data,
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { ApiResponseError } from "../lib/api-client";
import { serverClient } from "../lib/client.server";
import { emptyListings, services, type Listing } from "../lib/listing";
import { ListingDetail } from "../components/listing-detail";
import { Pagination } from "../components/pagination";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { SymbolIcon } from "../components/symbol";
import { BookingRows } from "../components/booking-rows";
import { csrfCookie } from "../lib/identity.server";
type S = components["schemas"];
import { Field } from "../components/listing-editor/fields";
import {
  ListingHistory,
  Transition,
} from "../components/listing-editor/listing-actions";
import { listingAction } from "../lib/listing-action.server";
export const headers = () => ({ "Cache-Control": "no-store" });
export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const review = url.pathname.replace(/\/+$/, "") === "/listing-review";
  const client = serverClient(request, 8000);
  let user: S["UserDto"] | null = null;
  let page = emptyListings;
  let requests: S["BookingSummary"][] | null = [];
  let error: string | null = null;
  let status = 200;
  try {
    user = (await client.me()).data;
    const filters = new URLSearchParams(url.searchParams);
    if (!filters.get("featured")) filters.delete("featured");
    if (review) {
      page = (await client.adminListings(filters.toString())).data;
    } else {
      [page, requests] = await Promise.all([
        client.ownedListings(filters.toString()).then((r) => r.data),
        client
          .bookings("provider=true&status=requested")
          .then((r) => r.data.slice(0, 3))
          .catch(() => null),
      ]);
    }
  } catch (e) {
    status = e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
    error =
      status === 401
        ? "Sign in to manage your listings."
        : status === 403
          ? "Your account does not have permission to view this area."
          : status === 404
            ? "This listing could not be found."
            : status === 422
              ? "Check the search filters and page number."
              : "The listing service is unavailable. Please try again.";
  }
  return data(
    {
      review,
      user,
      page,
      requests,
      error,
      csrf: csrfCookie(request),
      query: Object.fromEntries(url.searchParams),
    },
    { status, headers: headers() },
  );
}
export async function action(args: ActionFunctionArgs) {
  // Only the staff queue posts actions here. Provider actions are tied to
  // the listing ID in the editor URL.
  if (
    new URL(args.request.url).pathname.replace(/\/+$/, "") !== "/listing-review"
  )
    return data(
      { error: "Open the listing to make a change." },
      { status: 405, headers: headers() },
    );
  return listingAction(args, "review");
}
function RoomArchive({ listing, csrf }: { listing: Listing; csrf: string }) {
  const rooms = listing.property?.rooms;
  if (listing.status === "archived" || !rooms || rooms.length < 2) return null;
  return (
    <details className="mt-4">
      <summary>Archive a room type</summary>
      <p className="my-2">
        Archiving a room sends the listing back for review.
      </p>
      <Form method="post" className="account-form">
        <input type="hidden" name="intent" value="transition" />
        <input type="hidden" name="csrf" value={csrf} />
        <input type="hidden" name="id" value={listing.id} />
        <input type="hidden" name="revision" value={listing.revision} />
        <label className="field">
          Room type
          <select name="room_id" required defaultValue="">
            <option value="">Choose a room type</option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id ?? ""}>
                {room.name}
              </option>
            ))}
          </select>
        </label>
        <Field name="reason" label="Reason for archival" />
        <button name="action" value="archive_room">
          Archive room type
        </button>
      </Form>
    </details>
  );
}
function ListingFilters({
  query,
  review,
}: {
  query: Record<string, string>;
  review: boolean;
}) {
  return (
    <Form
      method="get"
      className="filter-bar account-card"
      key={new URLSearchParams(query).toString()}
    >
      <Field
        name="q"
        label="Search listings"
        value={query.q}
        required={false}
      />
      <label className="field">
        Service
        <select name="kind" defaultValue={query.kind ?? ""}>
          <option value="">All services</option>
          {Object.entries(services).map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {review && (
        <>
          <label className="field">
            Review status
            <select name="status" defaultValue={query.status ?? ""}>
              <option value="">All statuses</option>
              {[
                "submitted",
                "draft",
                "changes_requested",
                "rejected",
                "approved",
                "archived",
              ].map((v) => (
                <option value={v} key={v}>
                  {v.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Featured status
            <select name="featured" defaultValue={query.featured ?? ""}>
              <option value="">Any</option>
              <option value="true">Featured</option>
              <option value="false">Unfeatured</option>
            </select>
          </label>
        </>
      )}
      <button>Apply filters</button>
      {Object.values(query).some(Boolean) && (
        <Link to={review ? "/listing-review" : "/manage"} className="underline">
          Clear
        </Link>
      )}
    </Form>
  );
}

function ListingRow({
  l,
  review,
  csrf,
}: {
  l: Listing;
  review: boolean;
  csrf: string;
}) {
  return (
    <section className={review ? "account-card review-record" : "listing-row"}>
      <div className="listing-summary">
        {!review && l.media_ids[0] && (
          <img
            src={`/api/v1/media/${l.media_ids[0]}?variant=thumbnail`}
            width="112"
            height="84"
            loading="lazy"
            alt=""
          />
        )}
        <div>
          <h2>{l.title}</h2>
          <p>
            {l.kind} · {l.status} · Revision {l.revision}
            {l.published ? " · Published" : " · Not public"}
            {l.featured && " · Featured"}
          </p>
        </div>
        <Link className="text-link" to={`/inventory/${l.id}`}>
          Inventory and pricing
        </Link>
      </div>
      {review ? (
        <>
          <ListingDetail l={l} embedded />
          {l.vehicle?.credential_media_id && (
            <a
              className="underline"
              href={`/api/v1/media/${l.vehicle.credential_media_id}`}
            >
              Review private credential document
            </a>
          )}
          <ListingHistory l={l} />
          <Transition l={l} csrf={csrf} review />
          <RoomArchive listing={l} csrf={csrf} />
        </>
      ) : (
        <div className="wrap-actions">
          <Link to={`/manage/${l.id}`} className="action secondary">
            Edit listing
          </Link>
          <Link to={`/tickets?listing=${l.id}`} className="text-link">
            Ask about listing review
          </Link>
        </div>
      )}
    </section>
  );
}

export default function CatalogManagement() {
  const { review, user, page, requests, error, csrf, query } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const saving = useNavigation().state === "submitting";
  return (
    <main id="main" tabIndex={-1} className="account-shell space-y-5">
      <div className="page-heading">
        <h1>{review ? "Listing review" : "Your listings"}</h1>
        {!error && !review && (
          <div className="wrap-actions">
            {(["property", "vehicle", "tour"] as const)
              .filter((k) =>
                user?.capabilities.includes(
                  k === "tour" ? "tour_guide" : k + "_owner",
                ),
              )
              .map((k) => (
                <Link
                  key={k}
                  className="action secondary"
                  to={`/manage/new/${k}`}
                >
                  <SymbolIcon name={k} size={18} />
                  New {k}
                </Link>
              ))}
            {!user?.capabilities.length && (
              <Link className="action" to="/providers">
                Become a provider
              </Link>
            )}
          </div>
        )}
      </div>
      {error && (
        <div role="alert" className="notice">
          {error}{" "}
          {!user && (
            <Link to="/login" className="underline">
              Sign in
            </Link>
          )}
        </div>
      )}
      {result?.error && (
        <p ref={feedback} tabIndex={-1} role="alert" className="notice">
          {result.error}
        </p>
      )}
      {saving && <p role="status">Saving…</p>}
      {!error && (
        <>
          {!review && !!user?.capabilities.length && (
            <section className="account-card">
              <div className="section-heading">
                <h2>Booking requests</h2>
                <Link
                  className="text-link"
                  to="/bookings?provider=true&status=requested"
                >
                  View all requests
                </Link>
              </div>
              {requests === null ? (
                <p role="alert">
                  We couldn’t load booking requests. Open the booking queue to
                  try again.
                </p>
              ) : requests.length ? (
                <BookingRows area="provider" rows={requests} />
              ) : (
                <p>You're up to date. New requests will appear here.</p>
              )}
            </section>
          )}
          <ListingFilters query={query} review={review} />
          {page.total === 0 ? (
            <div className="account-card empty-state">
              <h2>No matching listings.</h2>
              <p>
                {review
                  ? "Try another status or clear the filters."
                  : "Create a listing for an approved service or check your enrollment."}
              </p>
            </div>
          ) : (
            <>
              <p className="collection-note">
                {page.total} {page.total === 1 ? "listing" : "listings"}
              </p>
              <div
                className={review ? "review-list" : "account-card listing-list"}
              >
                {page.items.map((l) => (
                  <ListingRow l={l} key={l.id} csrf={csrf} review={review} />
                ))}
              </div>
              <Pagination page={page} query={query} />
            </>
          )}
        </>
      )}
    </main>
  );
}
