import {
  data,
  redirect,
  Form,
  Link,
  useLoaderData,
  useActionData,
  useRevalidator,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { useState } from "react";
import type { components } from "../api/schema";
import { createApiClient, ApiResponseError } from "../lib/api-client";
import { serverClient } from "../lib/client.server";
import {
  cents,
  emptyListings,
  price,
  services,
  type Listing,
} from "../lib/listing";
import { ListingDetail } from "../components/listing-detail";
import { Pagination } from "../components/pagination";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { SymbolIcon } from "../components/symbol";
import { BookingRows } from "../components/booking-rows";
import {
  identityRequest,
  publicOrigin,
  csrfCookie,
  readIdentityForm,
} from "../lib/identity.server";
type S = components["schemas"];
type Media = S["MediaDto"];
export const headers = () => ({ "Cache-Control": "no-store" });
export async function loader({ request, params }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const review = url.pathname.replace(/\/+$/, "") === "/listing-review";
  const client = serverClient(request, 8000);
  let user: S["UserDto"] | null = null;
  let page = emptyListings;
  let listing: Listing | null = null;
  let media: Media[] = [];
  let requests: S["BookingSummary"][] | null = [];
  let error: string | null = null;
  let status = 200;
  try {
    user = (await client.me()).data;
    const filters = new URLSearchParams(url.searchParams);
    if (!filters.get("featured")) filters.delete("featured");
    if (review) {
      page = (await client.adminListings(filters.toString())).data;
    } else if (params.id || params.kind) {
      [media, listing] = await Promise.all([
        client.media().then((r) => r.data),
        params.id ? client.ownedListing(params.id).then((r) => r.data) : null,
      ]);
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
  if (params.kind && !Object.hasOwn(services, params.kind)) {
    status = 404;
    error = "Unknown listing category.";
  }
  return data(
    {
      review,
      user,
      page,
      listing,
      media,
      requests,
      error,
      kind: params.kind ?? listing?.kind ?? null,
      csrf: csrfCookie(request),
      query: Object.fromEntries(url.searchParams),
    },
    { status, headers: headers() },
  );
}
const lines = (s: string) =>
  s
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
export async function action({ request, params }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  let form: URLSearchParams;
  try {
    form = await readIdentityForm(request, 65536);
  } catch {
    return data(
      { error: "The form is too large or invalid." },
      { status: 413 },
    );
  }
  const v = (key: string) => form.get(key) ?? "";
  const intent = v("intent");
  let path: string;
  let method = "POST";
  let input: unknown;
  try {
    if (intent === "save") {
      const kind = params.kind ?? v("kind");
      const lid = params.id;
      const payload: S["ListingInput"] = {
        expected_revision: lid ? Number(v("revision")) : null,
        kind,
        title: v("title"),
        description: v("description"),
        city: v("city"),
        country: v("country"),
        amenities: lines(v("amenities")),
        currency: "PKR",
        rate_minor: cents(v("rate")),
        media_ids: form.getAll("media_ids"),
        property: null,
        vehicle: null,
        tour: null,
      };
      if (kind === "property") {
        const count = Number(v("room_count"));
        if (!Number.isInteger(count) || count < 1 || count > 30)
          throw new Error("Add between one and thirty room types.");
        payload.property = {
          property_type: v("property_type"),
          address: v("address"),
          check_in: v("check_in"),
          check_out: v("check_out"),
          cancellation_policy: v("cancellation_policy"),
          house_rules: v("house_rules"),
          rooms: Array.from({ length: count }, (_, i) => ({
            id: v(`room_${i}_id`) || null,
            name: v(`room_${i}_name`),
            capacity: Number(v(`room_${i}_capacity`)),
            units: Number(v(`room_${i}_units`)),
            beds: v(`room_${i}_beds`),
            rate_minor: cents(v(`room_${i}_rate`)),
          })),
        };
      } else if (kind === "vehicle")
        payload.vehicle = {
          make: v("make"),
          model: v("model"),
          year: Number(v("year")),
          seats: Number(v("seats")),
          transmission: v("transmission"),
          fuel: v("fuel"),
          pricing_unit: v("pricing_unit"),
          driver_policy: v("driver_policy"),
          insurance_policy: v("insurance_policy"),
          deposit_minor: cents(v("deposit")),
          license_requirement: v("license_requirement"),
          credential_media_id: v("credential_media_id"),
        };
      else if (kind === "tour")
        payload.tour = {
          duration_minutes: Number(v("duration_minutes")),
          languages: lines(v("languages")),
          itinerary: lines(v("itinerary")),
          inclusions: lines(v("inclusions")),
          exclusions: lines(v("exclusions")),
          requirements: v("requirements"),
          departure_policy: v("departure_policy"),
          capacity: Number(v("capacity")),
          meeting_point: v("meeting_point"),
        };
      else throw new Error("Choose a valid listing category.");
      input = payload;
      path = lid
        ? `/provider/listings/${encodeURIComponent(lid)}`
        : "/provider/listings";
      method = lid ? "PUT" : "POST";
    } else if (intent === "transition") {
      const review =
        new URL(request.url).pathname.replace(/\/+$/, "") === "/listing-review";
      const action = v("action");
      if (
        !(
          review
            ? [
                "approved",
                "changes_requested",
                "rejected",
                "publish",
                "unpublish",
                "feature",
                "unfeature",
                "archive",
                "archive_room",
              ]
            : ["submit", "publish", "unpublish", "archive"]
        ).includes(action)
      )
        throw new Error("Unknown listing action.");
      path = `/${review ? "admin" : "provider"}/listings/${encodeURIComponent(params.id ?? v("id"))}/actions`;
      input = {
        expected_revision: Number(v("revision")),
        action,
        reason: v("reason") || null,
        ...(action === "archive_room" ? { room_id: v("room_id") } : {}),
      };
    } else throw new Error("Unknown action.");
  } catch (e) {
    return data(
      { error: e instanceof Error ? e.message : "Check the fields." },
      { status: 422 },
    );
  }
  try {
    const { response, body } = await identityRequest(
      request,
      `/api/v1${path}`,
      method,
      input,
      false,
      v("csrf"),
    );
    const result = body as { data?: Listing; error?: { code: string } };
    if (!response.ok) {
      const code = result.error?.code;
      return data(
        {
          error:
            code === "LISTING_SUBMISSIONS_PAUSED"
              ? "New listing submissions are temporarily paused. You can continue editing your draft."
              : code === "IMAGE_REQUIRED"
                ? "Upload and select an image before submitting."
                : code === "INVALID_MEDIA"
                  ? "Select only your completed images and a completed private credential document."
                  : code === "ROOM_HAS_ALLOCATIONS"
                    ? "This room has inventory allocations and cannot be archived."
                    : code === "LAST_ACTIVE_ROOM"
                      ? "Archive the listing to remove its last active room."
                      : response.status === 409
                        ? "This listing changed or its status does not allow this action. Reload and try again."
                        : response.status === 403
                          ? "Provider approval or administrator permission is required."
                          : response.status === 404
                            ? "The listing or room belongs to another account or is unavailable."
                            : "Check the fields and session, then try again.",
        },
        { status: response.status },
      );
    }
    return redirect(
      intent === "save"
        ? `/manage/${result.data!.id}`
        : new URL(request.url).pathname + new URL(request.url).search,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return data(
      { error: "The listing service is unavailable." },
      { status: 503 },
    );
  }
}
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
      <input
        name={name}
        defaultValue={value}
        type={type}
        required={required}
        maxLength={type === "text" ? 1000 : undefined}
      />
    </label>
  );
}
function Area({
  name,
  label,
  value = "",
  required = true,
}: {
  name: string;
  label: string;
  value?: string;
  required?: boolean;
}) {
  return (
    <label className="field">
      {label}
      <textarea
        name={name}
        defaultValue={value}
        required={required}
        rows={4}
        maxLength={name === "description" ? 8000 : 6000}
      />
    </label>
  );
}
function Select({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value?: string;
  options: string[];
}) {
  return (
    <label className="field">
      {label}
      <select name={name} defaultValue={value ?? options[0]}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o ? o.replaceAll("_", " ") : "Any"}
          </option>
        ))}
      </select>
    </label>
  );
}
function Transition({
  l,
  csrf,
  review = false,
}: {
  l: Listing;
  csrf: string;
  review?: boolean;
}) {
  const actions = review
    ? [
        ...(l.status === "submitted"
          ? ["approved", "changes_requested", "rejected"]
          : []),
        ...(l.published
          ? ["unpublish", l.featured ? "unfeature" : "feature"]
          : l.status === "approved"
            ? ["publish"]
            : []),
        ...(l.status !== "archived" ? ["archive"] : []),
      ]
    : l.status === "archived"
      ? []
      : l.status === "approved"
        ? [l.published ? "unpublish" : "publish", "archive"]
        : l.status === "submitted"
          ? ["archive"]
          : ["submit", "archive"];
  if (actions.length === 0) return null;
  return (
    <Form method="post" className="account-form">
      <input type="hidden" name="intent" value="transition" />
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="id" value={l.id} />
      <input type="hidden" name="revision" value={l.revision} />
      {review && <Field name="reason" label="Reason for change" />}
      {actions.map((a) => (
        <button key={a} name="action" value={a}>
          {review && a === "unpublish"
            ? "Unpublish and request changes"
            : a.replaceAll("_", " ")}
        </button>
      ))}
    </Form>
  );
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
function ListingHistory({ l }: { l: Listing }) {
  return (
    <details>
      <summary>Decision history</summary>
      {l.history.length === 0 && <p>No recorded actions.</p>}
      <ol className="space-y-2">
        {l.history.map((event, i) => {
          if (!event || typeof event !== "object" || !("action" in event))
            return null;
          return (
            <li key={i}>
              {String(event.action).replaceAll("_", " ")}
              {"reason" in event && event.reason
                ? `: ${String(event.reason)}`
                : ""}
              {"at" in event && typeof event.at === "string" && (
                <>
                  {" "}
                  · <time dateTime={event.at}>{event.at.slice(0, 10)}</time>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
function Upload({ csrf }: { csrf: string }) {
  const [state, setState] = useState("");
  const revalidator = useRevalidator();
  const [busy, setBusy] = useState(false);
  return (
    <section className="account-card mb-6">
      <h2>Images and private documents</h2>
      <p>
        JPEG/PNG images and PDF credential documents, up to 5 MB. Images become
        public only with a published listing. Documents stay private.
      </p>
      <label className="field mt-4">
        Upload file
        <input
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          disabled={busy}
          onChange={async (e) => {
            const file = e.currentTarget.files?.[0];
            if (!file) return;
            setBusy(true);
            setState("Uploading and validating…");
            try {
              if (file.size > 5242880) throw new Error("File exceeds 5 MB.");
              const client = createApiClient({
                origin: window.location.origin,
                csrfToken: () => csrf,
                timeoutMs: 30000,
              });
              const upload = (
                await client.initiateUpload({
                  purpose:
                    file.type === "application/pdf"
                      ? "provider_document"
                      : "listing_image",
                  content_type: file.type,
                  size: file.size,
                })
              ).data;
              await client.uploadBytes(
                upload.id,
                new Uint8Array(await file.arrayBuffer()),
              );
              await client.completeUpload(upload.id);
              setState("Upload complete. Select it in your listing below.");
              revalidator.revalidate();
            } catch (e) {
              setState(
                e instanceof ApiResponseError
                  ? "Upload rejected. Check file type, size and provider approval."
                  : e instanceof Error
                    ? e.message
                    : "Upload failed.",
              );
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      <p aria-live="polite" className="mt-3">
        {state}
      </p>
    </section>
  );
}
function Editor({
  l,
  kind,
  media,
  csrf,
}: {
  l: Listing | null;
  kind: string;
  media: Media[];
  csrf: string;
}) {
  const property = l?.property;
  const vehicle = l?.vehicle;
  const tour = l?.tour;
  const [rooms, setRooms] = useState<(S["Room"] & { uiKey: string })[]>(
    (
      property?.rooms ?? [
        {
          id: null,
          name: "",
          capacity: 2,
          units: 1,
          beds: "",
          rate_minor: "0",
        },
      ]
    ).map((r, i) => ({ ...r, uiKey: r.id ?? `new-${i}` })),
  );
  return (
    <>
      <Upload csrf={csrf} />
      <Form method="post" className="account-card account-form">
        <input type="hidden" name="intent" value="save" />
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="revision" value={l?.revision ?? 0} />
        <input type="hidden" name="csrf" value={csrf} />
        <h2>
          {l ? "Edit" : "Create"} {kind}
        </h2>
        <Field name="title" label="Title" value={l?.title} />
        <Area name="description" label="Description" value={l?.description} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field name="city" label="City" value={l?.city} />
          <Field
            name="country"
            label="Country"
            value={l?.country ?? "Pakistan"}
          />
        </div>
        <Field
          name="rate"
          label={
            kind === "tour"
              ? "Base rate (PKR; shared: per person, private: per group)"
              : "Base rate (PKR, before date-based pricing)"
          }
          value={l ? price(l.rate_minor).replaceAll(",", "") : ""}
        />
        <Area
          name="amenities"
          label="Facilities / amenities (one per line)"
          value={l?.amenities.join("\n")}
          required={false}
        />
        {kind === "property" && (
          <>
            <Field
              name="property_type"
              label="Property type"
              value={property?.property_type}
            />
            <Field
              name="address"
              label="Property address (public when published)"
              value={property?.address}
            />
            <Field
              name="check_in"
              label="Check-in time"
              type="time"
              value={property?.check_in ?? "14:00"}
            />
            <Field
              name="check_out"
              label="Check-out time"
              type="time"
              value={property?.check_out ?? "11:00"}
            />
            <Area
              name="cancellation_policy"
              label="Cancellation policy"
              value={property?.cancellation_policy}
            />
            <Area
              name="house_rules"
              label="House rules"
              value={property?.house_rules}
            />
            <h3 className="text-xl font-semibold">Room types</h3>
            <input type="hidden" name="room_count" value={rooms.length} />
            {rooms.map((r, i) => (
              <section className="rounded-xl border p-4" key={r.uiKey}>
                <input type="hidden" name={`room_${i}_id`} value={r.id ?? ""} />
                <Field
                  name={`room_${i}_name`}
                  label="Room name"
                  value={r.name}
                />
                <Field
                  name={`room_${i}_beds`}
                  label="Bed configuration"
                  value={r.beds}
                />
                <Field
                  name={`room_${i}_capacity`}
                  label="Guests per room"
                  value={r.capacity}
                  type="number"
                />
                <Field
                  name={`room_${i}_units`}
                  label="Number of rooms"
                  value={r.units}
                  type="number"
                />
                <Field
                  name={`room_${i}_rate`}
                  label="Room base rate (PKR)"
                  value={price(r.rate_minor).replaceAll(",", "")}
                />
                {rooms.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setRooms(rooms.filter((_, index) => index !== i))
                    }
                  >
                    Remove room type
                  </button>
                )}
              </section>
            ))}
            {rooms.length < 30 && (
              <button
                type="button"
                onClick={() =>
                  setRooms([
                    ...rooms,
                    {
                      id: null,
                      uiKey: crypto.randomUUID(),
                      name: "",
                      capacity: 2,
                      units: 1,
                      beds: "",
                      rate_minor: "0",
                    },
                  ])
                }
              >
                Add room type
              </button>
            )}
          </>
        )}
        {kind === "vehicle" && (
          <>
            <Field name="make" label="Make" value={vehicle?.make} />
            <Field name="model" label="Model" value={vehicle?.model} />
            <Field
              name="year"
              label="Year"
              type="number"
              value={vehicle?.year}
            />
            <Field
              name="seats"
              label="Seats"
              type="number"
              value={vehicle?.seats}
            />
            <Select
              name="transmission"
              label="Transmission"
              value={vehicle?.transmission}
              options={["automatic", "manual"]}
            />
            <Select
              name="fuel"
              label="Fuel"
              value={vehicle?.fuel}
              options={["petrol", "diesel", "electric", "hybrid"]}
            />
            <Select
              name="pricing_unit"
              label="Base pricing unit"
              value={vehicle?.pricing_unit}
              options={["day", "hour"]}
            />
            <Area
              name="driver_policy"
              label="Driver policy"
              value={vehicle?.driver_policy}
            />
            <Area
              name="insurance_policy"
              label="Insurance policy"
              value={vehicle?.insurance_policy}
            />
            <Field
              name="deposit"
              label="Deposit (PKR)"
              value={
                vehicle ? price(vehicle.deposit_minor).replaceAll(",", "") : "0"
              }
            />
            <Area
              name="license_requirement"
              label="Licence requirements"
              value={vehicle?.license_requirement}
            />
            <label className="field">
              Private credential document
              <select
                name="credential_media_id"
                required
                defaultValue={vehicle?.credential_media_id ?? ""}
              >
                <option value="">Select uploaded PDF</option>
                {media
                  .filter(
                    (m) =>
                      m.purpose === "provider_document" &&
                      m.status === "complete",
                  )
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id.slice(0, 8)} · PDF
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        {kind === "tour" && (
          <>
            <Field
              name="duration_minutes"
              label="Duration (minutes)"
              type="number"
              value={tour?.duration_minutes}
            />
            <Field
              name="capacity"
              label="Maximum group size"
              type="number"
              value={tour?.capacity}
            />
            <Select
              name="departure_policy"
              label="Departure type"
              options={["shared", "private"]}
              value={tour?.departure_policy}
            />
            <Area
              name="languages"
              label="Languages (one per line)"
              value={tour?.languages.join("\n")}
            />
            <Area
              name="itinerary"
              label="Itinerary steps (one per line)"
              value={tour?.itinerary.join("\n")}
            />
            <Area
              name="inclusions"
              label="Included (one per line)"
              value={tour?.inclusions.join("\n")}
              required={false}
            />
            <Area
              name="exclusions"
              label="Excluded (one per line)"
              value={tour?.exclusions.join("\n")}
              required={false}
            />
            <Area
              name="requirements"
              label="Guest requirements"
              value={tour?.requirements}
            />
            <Field
              name="meeting_point"
              label="Meeting point"
              value={tour?.meeting_point}
            />
          </>
        )}
        <fieldset>
          <legend>Select listing photos</legend>
          <div className="grid grid-cols-3 gap-4">
            {media
              .filter(
                (m) => m.purpose === "listing_image" && m.status === "complete",
              )
              .map((m) => (
                <label key={m.id}>
                  <img
                    src={`/api/v1/media/${m.id}?variant=thumbnail`}
                    alt="Your uploaded listing photo"
                    className="mb-2 h-24 w-full object-cover"
                  />
                  <input
                    type="checkbox"
                    name="media_ids"
                    value={m.id}
                    defaultChecked={l?.media_ids.includes(m.id)}
                  />{" "}
                  Include photo
                </label>
              ))}
          </div>
        </fieldset>
        <button>Save listing draft</button>
        <p>
          Editing an approved listing removes publication and requires review
          again. Date availability is managed in Inventory and pricing; quotes
          do not reserve capacity.
        </p>
      </Form>
    </>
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
  const {
    review,
    user,
    page,
    listing,
    media,
    requests,
    error,
    kind,
    csrf,
    query,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const saving = useNavigation().state === "submitting";
  const editing = !review && kind;
  return (
    <main id="main" tabIndex={-1} className="account-shell space-y-5">
      {editing && (
        <Link className="back-link" to="/manage">
          My listings
        </Link>
      )}
      <div className="page-heading">
        <h1>
          {review
            ? "Listing review"
            : editing
              ? (listing?.title ?? `New ${kind}`)
              : "Your listings"}
        </h1>
        {!error && !review && !editing && (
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
      {!error &&
        (editing ? (
          <>
            {listing && (
              <section className="account-card">
                <p>
                  Status: {listing.status} · Revision {listing.revision} ·{" "}
                  {listing.published ? "Published" : "Not public"}
                </p>
                <Transition l={listing} csrf={csrf} />
                <ListingHistory l={listing} />
              </section>
            )}
            {(!listing ||
              !["submitted", "archived"].includes(listing.status)) && (
              <Editor
                key={`${listing?.id ?? kind}-${listing?.revision ?? 0}`}
                l={listing}
                kind={kind}
                media={media}
                csrf={csrf}
              />
            )}
          </>
        ) : (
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
                  className={
                    review ? "review-list" : "account-card listing-list"
                  }
                >
                  {page.items.map((l) => (
                    <ListingRow l={l} key={l.id} csrf={csrf} review={review} />
                  ))}
                </div>
                <Pagination page={page} query={query} />
              </>
            )}
          </>
        ))}
    </main>
  );
}
