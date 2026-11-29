import { useState } from "react";
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Travel workspace · FindoTrip" }];

function message(status: number) {
  return (
    (
      {
        401: "Sign in or check your password.",
        403: "Your account cannot perform this action.",
        404: "This listing, review, or booking is unavailable.",
        409: "This request conflicts with the current record. Reload and check the status.",
        422: "Check your entries and photo selection.",
        429: "Too many attempts. Try again later.",
      } as Record<number, string>
    )[status] ?? "The workspace is temporarily unavailable."
  );
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  const state = {
    exportFailed: new URL(request.url).searchParams.has("export_failed"),
    id: params.id ?? null,
    csrf: csrfCookie(request),
    me: null as S["UserDto"] | null,
    workspace: null as S["Workspace"] | null,
    reviews: [] as S["Review"][],
    error: null as string | null,
    signIn: false,
  };
  try {
    if (params.id) {
      const r = await identityRequest(
        request,
        `/api/v1/catalog/${encodeURIComponent(params.id)}/reviews`,
        "GET",
        undefined,
        true,
      );
      if (!r.response.ok)
        return data(
          { ...state, error: message(r.response.status) },
          { status: r.response.status },
        );
      return data({ ...state, reviews: (r.body as S["ReviewList"]).data });
    }
    const [me, workspace] = await Promise.all([
      identityRequest(request, "/api/v1/me"),
      identityRequest(request, "/api/v1/me/workspace"),
    ]);
    const failure = [me, workspace].find((r) => !r.response.ok);
    if (failure)
      return data(
        {
          ...state,
          error: message(failure.response.status),
          signIn: failure.response.status === 401,
        },
        { status: failure.response.status },
      );
    return data({
      ...state,
      me: (me.body as S["MeResponse"]).data,
      workspace: (workspace.body as S["WorkspaceResponse"]).data,
    });
  } catch {
    return data({ ...state, error: message(503) }, { status: 503 });
  }
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const f = await readIdentityForm(request);
    const intent = f.get("intent");
    let endpoint: string,
      method = "POST",
      input: unknown;
    if (intent === "save" || intent === "remove") {
      endpoint = `/api/v1/me/favorites/${encodeURIComponent(f.get("listing") ?? "")}`;
      method = "PUT";
      input = { saved: intent === "save" };
    } else if (intent === "settings") {
      endpoint = "/api/v1/me/settings";
      method = "PUT";
      input = {
        review_reminders: f.has("review_reminders"),
        chat_notifications: f.has("chat_notifications"),
        private_profile: f.has("private_profile"),
        appearance: f.get("appearance"),
      };
    } else if (intent === "deletion") {
      endpoint = `/api/v1/me/privacy/${intent}`;
      input = { password: f.get("password") };
    } else if (
      intent &&
      [
        "create",
        "edit",
        "withdraw",
        "reply",
        "report",
        "hide",
        "restore",
        "dismiss_reports",
      ].includes(intent)
    ) {
      endpoint = `/api/v1/booking-reviews/${encodeURIComponent(f.get("booking") ?? "")}`;
      input =
        intent === "create" || intent === "edit"
          ? {
              action: intent,
              quality: Number(f.get("quality")),
              communication: Number(f.get("communication")),
              value_score: Number(f.get("value_score")),
              body: f.get("body"),
              photo_ids: f.getAll("photo"),
            }
          : intent === "reply"
            ? { action: intent, body: f.get("body") }
            : intent === "withdraw"
              ? { action: intent }
              : { action: intent, reason: f.get("reason") };
    } else return data({ error: "Unknown workspace action." }, { status: 422 });
    const r = await identityRequest(
      request,
      endpoint,
      method,
      input,
      false,
      f.get("csrf") ?? "",
    );
    if (!r.response.ok)
      return data(
        { error: message(r.response.status) },
        { status: r.response.status },
      );
    if (intent === "save") return redirect("/workspace#favorites", 303);
    return data({ success: true });
  } catch {
    return data({ error: message(503) }, { status: 503 });
  }
}

function Fields({
  intent,
  booking,
  csrf,
}: {
  intent: string;
  booking?: string;
  csrf: string;
}) {
  return (
    <>
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="csrf" value={csrf} />
      {booking && <input type="hidden" name="booking" value={booking} />}
    </>
  );
}

function ReviewPhoto({ id }: { id: string }) {
  return (
    <a href={`/api/v1/media/${id}`}>
      <img
        className="h-24 w-24 rounded object-cover"
        alt="Guest review photo"
        src={`/api/v1/media/${id}?variant=thumbnail`}
        loading="lazy"
      />
    </a>
  );
}

function ReviewDetails({ review }: { review: S["Review"] }) {
  return (
    <>
      <p>
        <strong>{review.author}</strong> · {review.created_at.slice(0, 10)}
      </p>
      <p>
        Quality {review.quality}/5 · Communication {review.communication}/5 ·
        Value {review.value_score}/5
      </p>
      <p className="whitespace-pre-wrap">{review.body}</p>
      {review.photo_ids.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.photo_ids.map((id) => (
            <ReviewPhoto key={id} id={id} />
          ))}
        </div>
      )}
      {review.reply && (
        <p className="border-l pl-3">Provider reply: {review.reply}</p>
      )}
    </>
  );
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
  const { id, csrf, me, workspace, reviews, error, signIn, exportFailed } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const actionError = result && "error" in result ? result.error : null;
  const succeeded = result && "success" in result && result.success;
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-4xl space-y-5 px-6 py-10"
    >
      <nav className="flex flex-wrap gap-4">
        <Link className="underline" to="/catalog">
          Explore
        </Link>
        <Link className="underline" to="/account">
          Profile and security
        </Link>
        <Link className="underline" to="/bookings">
          Bookings and vouchers
        </Link>
        {id && (
          <Link className="underline" to={`/listings/${id}`}>
            Back to listing
          </Link>
        )}
      </nav>
      <h1 className="text-3xl font-semibold">
        {id ? "Guest reviews" : "Your travel workspace"}
      </h1>
      {(error || actionError) && (
        <p role="alert" className="notice">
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
      {id && !error && (
        <>
          {csrf ? (
            <Form method="post">
              <Fields intent="save" csrf={csrf} />
              <input type="hidden" name="listing" value={id} />
              <button>Save to favorites</button>
            </Form>
          ) : (
            <Link to="/login" className="underline">
              Sign in to save this listing
            </Link>
          )}
          {reviews.length === 0 && <p>No guest reviews yet.</p>}
          {reviews.map((r) => (
            <article className="account-card space-y-2" key={r.id}>
              <ReviewDetails review={r} />
              {csrf && (
                <details>
                  <summary>Report this review</summary>
                  <Form method="post" className="account-form">
                    <Fields intent="report" booking={r.id} csrf={csrf} />
                    <label className="field">
                      Reason
                      <input
                        name="reason"
                        required
                        minLength={3}
                        maxLength={400}
                      />
                    </label>
                    <button>Send report</button>
                  </Form>
                </details>
              )}
            </article>
          ))}
        </>
      )}
      {me && workspace && (
        <>
          <section className="account-card space-y-3" id="favorites">
            <h2 className="text-xl font-semibold">Saved favorites</h2>
            {workspace.favorites.length === 0 && <p>No saved listings yet.</p>}
            {workspace.favorites.map((f) => (
              <div className="flex flex-wrap items-center gap-3" key={f.id}>
                {f.available ? (
                  <Link className="underline" to={`/listings/${f.id}`}>
                    {f.title}
                  </Link>
                ) : (
                  <span>{f.title}</span>
                )}
                <Form method="post">
                  <Fields intent="remove" csrf={csrf} />
                  <input type="hidden" name="listing" value={f.id} />
                  <button aria-label={`Remove ${f.title} from favorites`}>
                    Remove
                  </button>
                </Form>
              </div>
            ))}
          </section>
          <section className="account-card space-y-3">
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
          {workspace.received.length > 0 && (
            <section className="account-card space-y-4">
              <h2 className="text-xl font-semibold">
                Reviews on your listings
              </h2>
              {workspace.received.map((r) => (
                <article className="space-y-2 border-t pt-3" key={r.id}>
                  <ReviewDetails review={r} />
                  <Form method="post" className="account-form">
                    <Fields
                      intent="reply"
                      booking={r.booking_id ?? undefined}
                      csrf={csrf}
                    />
                    <label className="field">
                      Provider reply
                      <textarea
                        name="body"
                        required
                        minLength={2}
                        maxLength={2000}
                        defaultValue={r.reply ?? ""}
                      />
                    </label>
                    <button>Save reply</button>
                  </Form>
                </article>
              ))}
            </section>
          )}
          {workspace.admin && (
            <section className="account-card space-y-4">
              <h2 className="text-xl font-semibold">Review moderation</h2>
              {workspace.flagged.length === 0 && (
                <p>No pending reports or hidden reviews.</p>
              )}
              {workspace.flagged.map((r) => (
                <article className="space-y-2 border-t pt-3" key={r.id}>
                  <p>
                    {r.reports} pending reports · {r.state}
                  </p>
                  <ReviewDetails review={r} />
                  {r.report_reasons.length > 0 && (
                    <ul>
                      {r.report_reasons.map((reason, index) => (
                        <li key={index}>{reason}</li>
                      ))}
                    </ul>
                  )}
                  {(r.state !== "withdrawn" || r.reports > 0) && (
                    <Form method="post" className="account-form">
                      <input
                        type="hidden"
                        name="booking"
                        value={r.booking_id ?? ""}
                      />
                      <input type="hidden" name="csrf" value={csrf} />
                      <label className="field">
                        Moderation reason
                        <input
                          name="reason"
                          minLength={3}
                          maxLength={400}
                          required
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {r.reports > 0 && (
                          <button name="intent" value="dismiss_reports">
                            Dismiss pending reports
                          </button>
                        )}
                        {r.state !== "withdrawn" && (
                          <button
                            name="intent"
                            value={r.state === "hidden" ? "restore" : "hide"}
                          >
                            {r.state === "hidden"
                              ? "Restore review"
                              : "Hide review"}
                          </button>
                        )}
                      </div>
                    </Form>
                  )}
                </article>
              ))}
            </section>
          )}
          <section className="account-card">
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
                <button>Request account deletion</button>
              </Form>
            )}
          </section>
        </>
      )}
    </main>
  );
}
