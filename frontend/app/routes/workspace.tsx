import { useState } from "react";
import { TripPlan } from "../components/trip-plan";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { serverClient } from "../lib/client.server";
import { ApiResponseError } from "../lib/api-client";
import {
  Form,
  Link,
  data,
  useActionData,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { csrfCookie } from "../lib/identity.server";
import { action, message } from "../lib/workspace.server";
import { Fields, ReviewDetails, ReviewPhoto } from "../components/review";
import styles from "../styles/reviews.css?url";

export { action };
export const links = () => [{ rel: "stylesheet", href: styles }];

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Travel workspace · FindoTrip" }];

export async function loader({ request }: LoaderFunctionArgs) {
  const state = {
    exportFailed: new URL(request.url).searchParams.has("export_failed"),
    csrf: csrfCookie(request),
    me: null as S["UserDto"] | null,
    workspace: null as S["Workspace"] | null,
    error: null as string | null,
    signIn: false,
  };
  try {
    const client = serverClient(request);
    const [me, workspace] = await Promise.all([
      client.me(),
      client.workspace(true),
    ]);
    return data({ ...state, me: me.data, workspace: workspace.data });
  } catch (e) {
    const status =
      e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
    return data(
      { ...state, error: message(status), signIn: status === 401 },
      { status },
    );
  }
}

function ReviewForm({
  booking,
  csrf,
  review,
}: {
  booking: string;
  csrf: string;
  review?: S["Review"];
}) {
  const [photos, setPhotos] = useState(review?.photo_ids ?? []);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const busy = useNavigation().state !== "idle";
  async function upload(file: File) {
    setError("");
    if (
      file.size < 1 ||
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png"].includes(file.type)
    ) {
      setError("Choose a JPEG or PNG up to 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const headers = {
        "X-CSRF-Token": csrf,
        "Content-Type": "application/json",
      };
      const created = await fetch("/api/v1/media/uploads", {
        method: "POST",
        headers,
        body: JSON.stringify({
          purpose: "review_photo",
          content_type: file.type,
          size: file.size,
        }),
      });
      if (!created.ok) throw new Error("Photo rejected");
      const {
        data: { id },
      } = (await created.json()) as S["MediaResponse"];
      const path = `/api/v1/media/${encodeURIComponent(id)}`;
      const sent = await fetch(path + "/content", {
        method: "PUT",
        headers: { "X-CSRF-Token": csrf },
        body: file,
      });
      if (!sent.ok) throw new Error("Photo upload failed");
      const completed = await fetch(path + "/complete", {
        method: "POST",
        headers,
      });
      if (!completed.ok) throw new Error("Photo processing failed");
      setPhotos((current) => [...current, id]);
    } catch {
      setError("The photo could not be added. Try another image.");
    } finally {
      setUploading(false);
    }
  }
  return (
    <Form method="post" className="account-form">
      <Fields
        intent={review ? "edit" : "create"}
        booking={booking}
        csrf={csrf}
      />
      {(["quality", "communication", "value_score"] as const).map((score) => (
        <label key={score} className="field">
          {score === "value_score"
            ? "Value"
            : score[0].toUpperCase() + score.slice(1)}
          <select name={score} required defaultValue={review?.[score] ?? ""}>
            <option value="" disabled>
              Choose 1 to 5
            </option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option value={n} key={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className="field">
        Review
        <textarea
          name="body"
          defaultValue={review?.body}
          required
          minLength={10}
          maxLength={3000}
        />
      </label>
      {photos.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {photos.map((id) => (
            <div key={id}>
              <input type="hidden" name="photo" value={id} />
              <ReviewPhoto id={id} />
              <button
                type="button"
                onClick={() => setPhotos((old) => old.filter((x) => x !== id))}
              >
                Remove photo
              </button>
            </div>
          ))}
        </div>
      )}
      <label className="field">
        Add review photo (JPEG or PNG)
        <input
          type="file"
          accept="image/jpeg,image/png"
          disabled={uploading || photos.length >= 5}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) void upload(file);
            e.currentTarget.value = "";
          }}
        />
      </label>
      {uploading && <p role="status">Uploading photo…</p>}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy || uploading}>
        {review ? "Save review edits" : "Publish review"}
      </button>
    </Form>
  );
}

export default function WorkspacePage() {
  const { csrf, me, workspace, error, signIn, exportFailed } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const actionError = result && "error" in result ? result.error : null;
  const feedback = useFeedbackFocus<HTMLParagraphElement>(actionError);
  const succeeded = result && "success" in result && result.success;
  return (
    <main id="main" tabIndex={-1} className="traveler-workspace space-y-6">
      <div className="page-heading">
        <h1>Your travel workspace</h1>
        {workspace && (
          <div className="wrap-actions">
            <Link to="/weather" className="text-link">
              Weather
            </Link>
            <Link to="/currency" className="text-link">
              Currency
            </Link>
            <Link to="/date-search" className="action">
              Search by date
            </Link>
          </div>
        )}
      </div>
      {(error || actionError) && (
        <p ref={feedback} tabIndex={-1} role="alert" className="notice">
          {error ?? actionError}
        </p>
      )}
      {succeeded && (
        <p role="status" className="notice">
          Saved.
        </p>
      )}
      {signIn && (
        <Link className="underline" to="/login">
          Sign in
        </Link>
      )}
      {me && workspace && (
        <>
          <TripPlan workspace={workspace} csrf={csrf} />
          <section className="account-card space-y-3" id="reviews">
            <h2 className="text-xl font-semibold">Reviews you can write</h2>
            {workspace.eligible.length === 0 && (
              <p>Completed services you can review will appear here.</p>
            )}
            {workspace.eligible.map((b) => (
              <details key={b.booking_id}>
                <summary>
                  {b.title}
                  {workspace.invitations.some(
                    (i) => i.booking_id === b.booking_id,
                  )
                    ? " · Review invitation"
                    : ""}
                </summary>
                <ReviewForm booking={b.booking_id} csrf={csrf} />
              </details>
            ))}
          </section>
          {workspace.written.length > 0 && (
            <section className="account-card space-y-4">
              <h2 className="text-xl font-semibold">Your reviews</h2>
              {workspace.written.map((r) => (
                <article className="space-y-2 border-t pt-3" key={r.id}>
                  <p>Status {r.state}</p>
                  <ReviewDetails review={r} />
                  {r.state === "visible" && (
                    <details>
                      <summary>Edit review</summary>
                      <ReviewForm
                        booking={r.booking_id ?? ""}
                        csrf={csrf}
                        review={r}
                      />
                    </details>
                  )}
                  {r.state !== "withdrawn" && (
                    <Form method="post">
                      <Fields
                        intent="withdraw"
                        booking={r.booking_id ?? undefined}
                        csrf={csrf}
                      />
                      <button>Withdraw review</button>
                    </Form>
                  )}
                </article>
              ))}
            </section>
          )}
          <div className="preference-grid">
            <section className="account-card" id="preferences">
              <h2 className="text-xl font-semibold">Preferences</h2>
              <Form method="post" className="account-form">
                <Fields intent="settings" csrf={csrf} />
                <label>
                  <input
                    type="checkbox"
                    name="review_reminders"
                    defaultChecked={me.preferences.review_reminders}
                  />{" "}
                  Show review invitations and reminders
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="chat_notifications"
                    defaultChecked={me.preferences.chat_notifications}
                  />{" "}
                  Chat notifications
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="private_profile"
                    defaultChecked={me.preferences.private_profile}
                  />{" "}
                  Use “Verified guest” on public reviews
                </label>
                <label className="field">
                  Appearance
                  <select
                    name="appearance"
                    defaultValue={me.preferences.appearance}
                  >
                    <option value="system">System</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
                <button>Save preferences</button>
              </Form>
            </section>
            <section className="account-card space-y-3" id="privacy">
              <h2 className="text-xl font-semibold">Privacy</h2>
              {exportFailed && (
                <p role="alert">
                  The export failed. Check your password and try again.
                </p>
              )}
              <Form
                method="post"
                className="account-form"
                action="/workspace/export"
                reloadDocument
              >
                <Fields intent="export" csrf={csrf} />
                <label className="field">
                  Current password
                  <input
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
                <button>Download my data</button>
              </Form>
              {workspace.deletion_requested ? (
                <p>Deletion request pending retention review.</p>
              ) : (
                <Form method="post" className="account-form">
                  <Fields intent="deletion" csrf={csrf} />
                  <label className="field">
                    Confirm password for deletion request
                    <input
                      type="password"
                      name="password"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <button className="danger">Request account deletion</button>
                </Form>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
