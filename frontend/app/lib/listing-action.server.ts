import { data, redirect, type ActionFunctionArgs } from "react-router";
import { actionClient, apiFailure } from "./client.server";
import { publicOrigin, readIdentityForm } from "./identity.server";
import {
  ListingFieldError,
  listingDecision,
  listingInput,
} from "./listing-form";

function problem(status: number, error: string, field?: string) {
  return data(
    { error, field, status },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

const knownErrors: Record<string, string> = {
  LISTING_SUBMISSIONS_PAUSED:
    "New listing submissions are temporarily paused. You can continue editing your draft.",
  IMAGE_REQUIRED: "Upload and select an image before submitting.",
  INVALID_MEDIA:
    "Use only your own completed photos and a completed private credential document.",
  ROOM_HAS_ALLOCATIONS:
    "This room has active bookings or holds. Keep enough rooms for those allocations.",
  LAST_ACTIVE_ROOM: "Archive the listing to remove its last active room.",
  CSRF_REJECTED: "Security check failed. Refresh this page and sign in again.",
};
function upstreamIssue(error: unknown) {
  const { status, code } = apiFailure(error);
  const message =
    code && Object.hasOwn(knownErrors, code)
      ? knownErrors[code]
      : status === 401
        ? "Sign in again before saving."
        : status === 403
          ? "Provider approval or administrator permission is required."
          : status === 404
            ? "The listing or room belongs to another account or is unavailable."
            : status === 409
              ? "The listing changed or its status prevents this action. Check the saved version before trying again."
              : status === 413
                ? "This draft is too large to save. Shorten the text and try again."
                : status === 422 || status === 400
                  ? "Check the listing details, room types and selected files."
                  : status === 429
                    ? "Too many requests. Wait a moment before trying again."
                    : "The listing service is unavailable. Check your saved listings before resubmitting.";
  return problem(status, message);
}

// The route selects the operation and identity scope. Never pass a posted
// URL, method, owner, staff flag or response body through to the browser.
export async function listingAction(
  { request, params }: ActionFunctionArgs,
  scope: "editor" | "review",
) {
  if (
    request.method !== "POST" ||
    request.headers.get("Origin") !== publicOrigin()
  )
    return problem(403, "Security check failed.");
  let form: URLSearchParams;
  try {
    // Unicode in an URL-encoded form can take up to three bytes per
    // UTF-8 byte. The catalog API limits the decoded JSON to 64 KiB.
    form = await readIdentityForm(
      request,
      scope === "editor" ? 3 * 65536 : 16384,
    );
  } catch {
    return problem(413, "The form is too large or invalid.");
  }
  const client = actionClient(request, form.get("csrf"));
  const staff = scope === "review";
  try {
    const intent = form.get("intent");
    if (form.getAll("intent").length !== 1 || form.getAll("csrf").length !== 1)
      return problem(422, "Check the form and try again.");
    if (intent === "save" && !staff) {
      const payload = listingInput(form, params);
      const { data: listing } = params.id
        ? await client.updateListing(params.id, payload)
        : await client.createListing(payload);
      return redirect("/manage/" + encodeURIComponent(listing.id), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    const id = staff ? form.get("id") : params.id;
    if (
      intent !== "transition" ||
      !id ||
      (staff && form.getAll("id").length !== 1)
    )
      return problem(422, "Choose a listing and an available action.");
    const command = listingDecision(form, staff);
    if (staff) await client.reviewListing(id, command);
    else await client.listingAction(id, command);
    const url = new URL(request.url);
    return redirect(
      staff
        ? "/listing-review" + url.search
        : "/manage/" + encodeURIComponent(id),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof ListingFieldError)
      return problem(422, error.message, error.field);
    return upstreamIssue(error);
  }
}
