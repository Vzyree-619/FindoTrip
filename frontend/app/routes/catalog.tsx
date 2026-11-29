import { AdminNavigation } from "../lib/admin-navigation";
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
import { readBackendOrigin } from "../../server/config.mjs";
import {
  identityRequest,
  publicOrigin,
  csrfCookie,
  readIdentityForm,
} from "../lib/identity.server";
type S = components["schemas"];
type Listing = S["ListingDto"];
type Media = S["MediaDto"];
const blankPage = {
  items: [] as Listing[],
  total: 0,
  page: 1,
  per_page: 12,
  has_more: false,
};
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [
  { title: "Explore stays, vehicles and tours · FindoTrip" },
];
export async function loader({ request, params }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const mode = url.pathname;
  const client = createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
    cookie: request.headers.get("Cookie"),
    timeoutMs: 8000,
  });
  let user: S["UserDto"] | null = null;
  let page: S["ListingsPage"] = blankPage;
  let listing: Listing | null = null;
  let media: Media[] = [];
  let host: S["ProviderDto"] | null = null;
  let error: string | null = null;
  let status = 200;
  try {
    if (mode.startsWith("/manage") || mode === "/listing-review") {
      user = (await client.me()).data;
      if (mode === "/listing-review") {
        const filters = new URLSearchParams(url.searchParams);
        if (!filters.get("featured")) filters.delete("featured");
        page = (await client.adminListings(filters.toString())).data;
      } else {
        media = (await client.media()).data;
        if (params.id) listing = (await client.ownedListing(params.id)).data;
        else if (!params.kind)
          page = (await client.ownedListings(url.searchParams.toString())).data;
      }
    } else if (params.id && mode.startsWith("/listings/")) {
      listing = (await client.listing(params.id)).data;
    } else if (params.id && mode.startsWith("/hosts/")) {
      host = (await client.provider(params.id)).data;
      url.searchParams.set("provider_id", params.id);
      page = (await client.catalog(publicFilters(url.searchParams))).data;
    } else {
      page = (await client.catalog(publicFilters(url.searchParams))).data;
    }
  } catch (e) {
    status =
      e instanceof ApiResponseError
        ? e.status
        : e instanceof InvalidPrice
          ? 422
          : 503;
    error =
      status === 401
        ? "Sign in to manage your listings."
        : status === 403
          ? "Your account does not have permission to view this area."
          : status === 404
            ? "This listing or provider is not public or could not be found."
            : status === 422
              ? "Check the search filters and page number."
              : "The listing service is unavailable. Please try again.";
  }
  if (params.kind && !["property", "vehicle", "tour"].includes(params.kind)) {
    status = 404;
    error = "Unknown listing category.";
  }
  return data(
    {
      mode,
      user,
      page,
      listing,
      media,
      host,
      error,
      kind: params.kind ?? listing?.kind ?? null,
      csrf: csrfCookie(request),
      query: Object.fromEntries(url.searchParams),
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
class InvalidPrice extends Error {}
function publicFilters(params: URLSearchParams) {
  const filters = new URLSearchParams(params);
  if (!filters.get("featured")) filters.delete("featured");
  for (const k of ["min_price", "max_price"]) {
    const value = filters.get(k);
    if (value) filters.set(k, cents(value));
  }
  return filters.toString();
}
const cents = (value: string) => {
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value))
    throw new InvalidPrice(
      "Enter a valid base rate with at most two decimal places.",
    );
  const [whole, fraction = ""] = value.split(".");
  return (BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))).toString();
};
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
      const review = new URL(request.url).pathname === "/listing-review";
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
function price(minor: string) {
  return (Number(minor) / 100).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
function Nav({ admin }: { admin: boolean }) {
  return (
    <nav className="mx-auto flex max-w-6xl flex-wrap gap-5 px-6 py-5">
      <Link to="/" className="mr-auto font-semibold text-forest">
        FindoTrip
      </Link>
      <Link to="/catalog">Explore</Link>
      <Link to="/date-search">Search dates</Link>
      <Link to="/bookings">Bookings</Link>
      <Link to="/chat">Messages</Link>
      <Link to="/workspace">Workspace</Link>
      <Link to="/manage">My listings</Link>
      <Link to="/providers">Provider enrollment</Link>
      <Link to="/account">Account</Link>
      {admin && <Link to="/listing-review">Listing review</Link>}
    </nav>
  );
}
function Cards({ items }: { items: Listing[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {items.map((l) => (
        <article
          key={l.id}
          className="overflow-hidden rounded-2xl border bg-white"
        >
          {l.media_ids[0] && (
            <img
              src={`/api/v1/media/${l.media_ids[0]}?variant=thumbnail`}
              alt={l.title}
              className="h-48 w-full object-cover"
            />
          )}
          <div className="p-5">
            <p className="eyebrow">
              {l.kind} · {l.city}
              {l.featured && " · Featured"}
            </p>
            <h2 className="my-3 text-xl font-semibold">
              <Link to={`/listings/${l.id}`}>{l.title}</Link>
            </h2>
            <p className="line-clamp-3 text-sm text-slate-600">
              {l.description}
            </p>
            <p className="mt-4 font-semibold">
              {l.currency} {price(l.rate_minor)}{" "}
              <span className="text-sm font-normal">base rate</span>
            </p>
          </div>
        </article>
      ))}
    </div>
  );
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
function Detail({ l, embedded = false }: { l: Listing; embedded?: boolean }) {
  return (
    <>
      <p className="eyebrow">
        {l.kind} · {l.city}, {l.country}
      </p>
      {!embedded && <h1 className="my-5 text-4xl font-semibold">{l.title}</h1>}
      <div className="mb-8 grid gap-3 md:grid-cols-3">
        {l.media_ids.map((id) => (
          <a href={`/api/v1/media/${id}`} key={id}>
            <img
              src={`/api/v1/media/${id}`}
              alt={l.title}
              className="h-64 w-full rounded-xl object-cover"
            />
          </a>
        ))}
      </div>
      <p className="whitespace-pre-wrap text-lg">{l.description}</p>
      <p className="my-4 text-xl font-semibold">
        {l.currency} {price(l.rate_minor)} base rate
      </p>
      <Link
        className="my-5 block rounded-lg bg-forest p-4 text-white"
        to={`/availability/${l.id}`}
      >
        Check dates and get a quote
      </Link>
      <p className="notice mb-6">
        Check the calendar for configured date availability and an expiring
        price quote.
      </p>
      <Link
        className="my-5 inline-block underline"
        to={`/listings/${l.id}/reviews`}
      >
        {l.rating_count
          ? `${l.rating}/5 · ${l.rating_count} reviews`
          : "Guest reviews"}{" "}
        and favorites
      </Link>
      <p>Facilities: {l.amenities.join(", ") || "None specified"}</p>
      <Link className="my-5 inline-block underline" to={`/hosts/${l.owner_id}`}>
        View provider profile
      </Link>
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
export default function Catalog() {
  const { mode, user, page, listing, media, host, error, kind, csrf, query } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const manage = mode.startsWith("/manage");
  const review = mode === "/listing-review";
  const editing = manage && kind;
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b bg-white">
        <Nav admin={user?.is_admin ?? false} />
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-6 py-12">
        {review && user?.is_admin && !error && <AdminNavigation />}
        {error ? (
          <div role="alert" className="notice">
            {error}
            {!user && manage && (
              <Link to="/login" className="ml-3 underline">
                Sign in
              </Link>
            )}
          </div>
        ) : (
          <>
            {!listing && (
              <>
                <p className="eyebrow">
                  {manage
                    ? "Provider workspace"
                    : review
                      ? "Administration"
                      : "Travel in Pakistan"}
                </p>
                <h1 className="my-5 text-4xl font-semibold">
                  {host
                    ? host.display_name
                    : editing
                      ? `New ${kind}`
                      : manage
                        ? "Your listings"
                        : review
                          ? "Listing review"
                          : "Find your next trip"}
                </h1>
                {host && (
                  <p className="mb-6">
                    {host.capabilities
                      .map((c) => c.replaceAll("_", " "))
                      .join(" · ")}
                  </p>
                )}
              </>
            )}
            {result?.error && (
              <p role="alert" className="notice my-5">
                {result.error}
              </p>
            )}
            {busy && <p aria-live="polite">Saving…</p>}
            {editing ? (
              <>
                <h1 className="mb-6 text-3xl font-semibold">
                  {listing?.title}
                </h1>
                {listing && (
                  <section className="account-card mb-6">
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
            ) : listing ? (
              <Detail l={listing} />
            ) : manage || review ? (
              <>
                <div className="my-6 flex gap-4">
                  {manage &&
                    ["property", "vehicle", "tour"].map((k) => (
                      <Link
                        key={k}
                        className="rounded-lg bg-forest px-4 py-3 text-white"
                        to={`/manage/new/${k}`}
                      >
                        New {k}
                      </Link>
                    ))}
                </div>
                {review && (
                  <Form
                    method="get"
                    className="account-card mb-6 grid gap-4 md:grid-cols-4"
                  >
                    <Field
                      name="q"
                      label="Search listings"
                      value={query.q}
                      required={false}
                    />
                    <Select
                      name="kind"
                      label="Service"
                      value={query.kind}
                      options={["", "property", "vehicle", "tour"]}
                    />
                    <Select
                      name="status"
                      label="Review status"
                      value={query.status}
                      options={[
                        "",
                        "draft",
                        "submitted",
                        "changes_requested",
                        "rejected",
                        "approved",
                        "archived",
                      ]}
                    />
                    <label className="field">
                      Featured status
                      <select
                        name="featured"
                        defaultValue={query.featured ?? ""}
                      >
                        <option value="">Any</option>
                        <option value="true">Featured</option>
                        <option value="false">Unfeatured</option>
                      </select>
                    </label>
                    <button>Apply filters</button>
                  </Form>
                )}
                {page.items.length === 0 && <p>No matching listings.</p>}
                <div className="grid gap-5 md:grid-cols-2">
                  {page.items.map((l) => (
                    <section key={l.id} className="account-card">
                      <h2>{l.title}</h2>
                      <Link
                        to={`/inventory/${l.id}`}
                        className="my-3 inline-block underline"
                      >
                        Inventory and pricing
                      </Link>
                      <p>
                        {l.kind} · {l.status} · Revision {l.revision}
                        {review &&
                          (l.published ? " · Published" : " · Not public")}
                        {review && l.featured && " · Featured"}
                      </p>
                      {manage ? (
                        <div className="flex flex-wrap gap-4">
                          <Link to={`/manage/${l.id}`} className="underline">
                            Edit listing
                          </Link>
                          <Link
                            to={`/tickets?listing=${l.id}`}
                            className="underline"
                          >
                            Ask about listing review
                          </Link>
                        </div>
                      ) : (
                        <>
                          <Detail l={l} embedded />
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
                      )}
                    </section>
                  ))}
                </div>
              </>
            ) : (
              <>
                <Form
                  method="get"
                  className="account-card mb-8 grid gap-4 md:grid-cols-4"
                >
                  {query.featured === "true" && (
                    <input type="hidden" name="featured" value="true" />
                  )}
                  <Field
                    name="q"
                    label="Search"
                    value={query.q}
                    required={false}
                  />
                  <Field
                    name="city"
                    label="City"
                    value={query.city}
                    required={false}
                  />
                  <label className="field">
                    Service
                    <select name="kind" defaultValue={query.kind ?? ""}>
                      <option value="">All services</option>
                      {["property", "vehicle", "tour"].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <Select
                    name="sort"
                    label="Sort"
                    value={query.sort}
                    options={["newest", "price_asc", "price_desc", "title"]}
                  />
                  <Field
                    name="amenity"
                    label="Facility"
                    value={query.amenity}
                    required={false}
                  />
                  <Field
                    name="min_price"
                    label="Minimum base rate (PKR)"
                    value={query.min_price}
                    required={false}
                  />
                  <Field
                    name="max_price"
                    label="Maximum base rate (PKR)"
                    value={query.max_price}
                    required={false}
                  />
                  <label className="field">
                    Minimum rating
                    <select
                      name="min_rating"
                      defaultValue={query.min_rating ?? "0"}
                    >
                      <option value="0">Any rating</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <button className="rounded-lg bg-forest px-4 py-3 text-white">
                    Search
                  </button>
                </Form>
                <p className="mb-5">
                  <Link
                    className="underline"
                    to={query.featured ? "/catalog" : "/catalog?featured=true"}
                  >
                    {query.featured
                      ? "Browse all listings"
                      : "Browse featured listings"}
                  </Link>
                </p>
                <p className="mb-5">
                  {page.total} published listings · Base rates shown. Check
                  dates for current availability and a complete quote.
                </p>
                {page.items.length ? (
                  <Cards items={page.items} />
                ) : (
                  <section className="account-card">
                    <h2>No matching listings</h2>
                    <p>
                      Try another city, service or filter. New listings appear
                      after provider and listing approval.
                    </p>
                  </section>
                )}
              </>
            )}
            {!listing && !editing && (
              <nav aria-label="Pagination" className="mt-8 flex gap-6">
                {page.page > 1 && (
                  <Link
                    to={`?${new URLSearchParams({ ...query, page: String(page.page - 1) })}`}
                  >
                    Previous
                  </Link>
                )}
                {page.has_more && (
                  <Link
                    to={`?${new URLSearchParams({ ...query, page: String(page.page + 1) })}`}
                  >
                    Next
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </main>
    </div>
  );
}
