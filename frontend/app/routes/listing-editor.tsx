import { useState } from "react";
import {
  data,
  Form,
  Link,
  useLoaderData,
  useNavigation,
  useActionData,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
  type MetaFunction,
  type ShouldRevalidateFunction,
} from "react-router";
import { Arrow } from "../components/brand";
import { ListingDetail } from "../components/listing-detail";
import {
  Area,
  DraftSection,
  ErrorField,
  Field,
  FieldPair,
} from "../components/listing-editor/fields";
import {
  ListingHistory,
  Transition,
} from "../components/listing-editor/listing-actions";
import { ListingMedia } from "../components/listing-editor/media";
import {
  DraftPreview,
  previewValues,
} from "../components/listing-editor/preview";
import { ServiceFields } from "../components/listing-editor/service-fields";
import { UnsavedChanges } from "../components/listing-editor/unsaved";
import { apiFailure, serverClient } from "../lib/client.server";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { csrfCookie } from "../lib/identity.server";
import { listingAction } from "../lib/listing-action.server";
import { isListingKind } from "../lib/listing-form";
import styles from "../styles/listing-editor.css?url";

export const headers = () => ({ "Cache-Control": "private, no-store" });
export const links = () => [{ rel: "stylesheet", href: styles }];
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  {
    title:
      (data?.draft?.listing?.title ??
        (data?.draft ? "New " + data.draft.kind : "Listing editor")) +
      " · FindoTrip",
  },
];

function unavailable(status: number) {
  const error =
    status === 401
      ? "Sign in to manage your listings."
      : status === 403
        ? "An approved provider application for this service is required."
        : status === 404
          ? "This listing or service could not be found."
          : "The listing editor is temporarily unavailable.";
  return data({ draft: null, error, status }, { status, headers: headers() });
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  if (params.kind && !isListingKind(params.kind)) return unavailable(404);
  const client = serverClient(request, 8000);
  try {
    const listing = params.id
      ? (await client.ownedListing(params.id)).data
      : null;
    const kind = params.kind ?? listing?.kind;
    if (!isListingKind(kind)) return unavailable(404);
    const editable =
      !listing || !["submitted", "archived"].includes(listing.status);
    if (!listing) {
      const capabilities = (await client.me()).data.capabilities;
      if (
        !capabilities.includes(kind === "tour" ? "tour_guide" : kind + "_owner")
      )
        return unavailable(403);
    }
    const media = editable ? (await client.media()).data : [];
    return data(
      {
        draft: { kind, listing, media, editable, csrf: csrfCookie(request) },
        error: null,
        status: 200,
      },
      { headers: headers() },
    );
  } catch (error) {
    return unavailable(apiFailure(error).status);
  }
}
export const action = (args: ActionFunctionArgs) =>
  listingAction(args, "editor");

// A rejected save must not replace a local draft with another tab’s
// revision. Successful redirects still fetch the server’s current version.
export const shouldRevalidate: ShouldRevalidateFunction = ({
  currentUrl,
  nextUrl,
  actionStatus,
  formMethod,
  defaultShouldRevalidate,
}) =>
  currentUrl.pathname === nextUrl.pathname &&
  formMethod === "POST" &&
  actionStatus !== undefined &&
  actionStatus >= 400
    ? false
    : defaultShouldRevalidate;

export default function ListingEditor() {
  const { draft, error, status } = useLoaderData<typeof loader>();
  if (!draft)
    return (
      <main id="main" tabIndex={-1}>
        <h1>Listing editor</h1>
        <p className="notice" role="alert">
          {error}{" "}
          {status === 401 ? (
            <Link className="underline" to="/login">
              Sign in
            </Link>
          ) : status === 403 ? (
            <Link className="underline" to="/providers">
              View enrollment
            </Link>
          ) : status === 404 ? (
            <Link className="underline" to="/manage">
              My listings
            </Link>
          ) : (
            <Link className="underline" reloadDocument to=".">
              Retry
            </Link>
          )}
        </p>
      </main>
    );
  return (
    <Draft
      key={`${draft.listing?.id ?? draft.kind}-${draft.listing?.revision ?? 0}`}
      draft={draft}
    />
  );
}

type EditorData = NonNullable<
  ReturnType<typeof useLoaderData<typeof loader>>["draft"]
>;
function Draft({ draft }: { draft: EditorData }) {
  const { listing, kind, media, csrf, editable } = draft;
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const navigation = useNavigation();
  const saving =
    navigation.state !== "idle" && navigation.formMethod === "POST";
  const [values, setValues] = useState(() => previewValues(listing));
  const [dirty, setDirty] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState(listing?.media_ids ?? []);
  const [cover, setCover] = useState(selected[0] ?? "");
  const markChanged = () => setDirty(true);
  const disabled = saving || uploading;
  const allowedTarget =
    result?.field &&
    !["kind", "room_count", "revision", "action"].includes(result.field);
  function locateError() {
    if (!result?.field) return;
    if (result.field === "photos") {
      document.getElementById("photos")?.focus();
      return;
    }
    const element = document.getElementsByName(result.field)[0];
    element?.focus();
  }
  return (
    <main id="main" tabIndex={-1} className="draft-editor space-y-5">
      <Link className="text-link" to="/manage">
        <Arrow back />
        My listings
      </Link>
      <div className="page-heading">
        <div>
          <h1>{listing?.title ?? "New " + kind}</h1>
          <p>
            {listing
              ? `Status: ${listing.status} · Revision ${listing.revision} · ${listing.published ? "Published" : "Not public"}`
              : "Save a private draft, then submit it for review."}
          </p>
        </div>
        {listing && (
          <Link
            className="action secondary"
            to={"/inventory/" + encodeURIComponent(listing.id)}
          >
            Inventory and pricing
            <Arrow />
          </Link>
        )}
      </div>
      {result?.error && (
        <p
          tabIndex={-1}
          role="alert"
          id="draft-error"
          className="notice"
          ref={feedback}
        >
          {result.error}{" "}
          {result.status === 409 && listing && (
            <a
              href={"/manage/" + encodeURIComponent(listing.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              Open the saved version in a new tab
            </a>
          )}
          {allowedTarget && (
            <button
              type="button"
              className="draft-locate"
              onClick={locateError}
            >
              Go to field
            </button>
          )}
        </p>
      )}
      {listing && (
        <section
          className="draft-actions account-card"
          aria-label="Listing status and actions"
        >
          <Transition l={listing} csrf={csrf} disabled={disabled || dirty} />
          {dirty && (
            <p>Save the draft before changing its publication status.</p>
          )}
          <ListingHistory l={listing} />
        </section>
      )}
      {!editable && listing ? (
        <section className="account-card">
          <h2>
            {listing.status === "submitted"
              ? "Awaiting review"
              : "Archived listing"}
          </h2>
          <ListingDetail l={listing} embedded />
        </section>
      ) : (
        <>
          <UnsavedChanges dirty={(dirty || uploading) && !saving} />
          <div className="draft-columns">
            <DraftPreview
              values={values}
              cover={cover}
              photos={selected.length}
              kind={kind}
            />
            <ErrorField.Provider value={result?.field}>
              <Form
                className="draft-form"
                id="listing-draft"
                method="post"
                onSubmit={(event) => {
                  if (disabled) event.preventDefault();
                }}
                onChange={(e) => {
                  const control = e.target;
                  if (
                    !(
                      control instanceof HTMLInputElement ||
                      control instanceof HTMLTextAreaElement ||
                      control instanceof HTMLSelectElement
                    ) ||
                    !control.name ||
                    control.type === "file"
                  )
                    return;
                  markChanged();
                  const { name, value } = control;
                  if (Object.hasOwn(values, name))
                    setValues((current) => ({ ...current, [name]: value }));
                }}
              >
                <input type="hidden" name="intent" value="save" />
                <input type="hidden" name="kind" value={kind} />
                <input
                  type="hidden"
                  name="revision"
                  value={listing?.revision ?? 0}
                />
                <input type="hidden" name="csrf" value={csrf} />
                <DraftSection id="basics" number={1} title="Listing essentials">
                  <Field
                    name="title"
                    label="Title"
                    maxLength={160}
                    value={listing?.title}
                  />
                  <FieldPair>
                    <Field
                      name="city"
                      label="City"
                      maxLength={100}
                      value={listing?.city}
                    />
                    <Field
                      name="country"
                      label="Country"
                      maxLength={80}
                      value={listing?.country ?? "Pakistan"}
                    />
                  </FieldPair>
                  <Area
                    name="description"
                    label="Description"
                    value={listing?.description}
                    maxLength={8000}
                    rows={4}
                    hint="Describe what guests can expect, including any limits on access."
                  />
                  <Field
                    name="rate"
                    label="Base rate (PKR)"
                    money
                    value={previewValues(listing).rate}
                    hint={
                      kind === "tour"
                        ? "Shared tours are priced per person. Private tours are priced per group."
                        : kind === "vehicle"
                          ? "Choose day or hour under Vehicle details."
                          : "Set individual room rates in Rooms and rates."
                    }
                  />
                  <Area
                    name="amenities"
                    label="Facilities and amenities (optional)"
                    required={false}
                    rows={2}
                    maxLength={6030}
                    value={listing?.amenities.join("\n")}
                    hint="One per line, up to 30."
                  />
                </DraftSection>
                <ServiceFields
                  listing={listing}
                  kind={kind}
                  markChanged={markChanged}
                />
                <ListingMedia
                  media={media}
                  csrf={csrf}
                  busy={uploading}
                  setBusy={setUploading}
                  selected={selected}
                  cover={cover}
                  attached={listing?.media_ids ?? []}
                  credential={
                    kind === "vehicle"
                      ? (listing?.vehicle?.credential_media_id ?? "")
                      : undefined
                  }
                  markChanged={markChanged}
                  onCover={(id) => {
                    markChanged();
                    setCover(id);
                  }}
                  onSelection={(ids) => {
                    markChanged();
                    setSelected(ids);
                    if (!ids.includes(cover)) setCover(ids[0] ?? "");
                  }}
                />
                <div className="draft-save account-card">
                  <div>
                    <strong>
                      {dirty
                        ? "Unsaved changes"
                        : listing
                          ? "Saved version"
                          : "Private draft"}
                    </strong>
                    <p>
                      {listing?.status === "approved"
                        ? "Changes need a new review before publication."
                        : "Saving keeps this draft private. You can submit it later."}
                    </p>
                  </div>
                  {listing?.status === "approved" && (
                    <label className="draft-confirm">
                      <input type="checkbox" required />
                      {listing.published
                        ? "Take this listing off the public site and save a new draft."
                        : "Replace the approved version with a draft for review."}
                    </label>
                  )}
                  <button disabled={disabled}>
                    {uploading
                      ? "Uploading…"
                      : saving
                        ? "Saving…"
                        : "Save listing draft"}
                  </button>
                </div>
              </Form>
            </ErrorField.Provider>
          </div>
        </>
      )}
    </main>
  );
}
