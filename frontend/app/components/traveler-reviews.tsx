import { useState } from "react";
import { Form, Link, useNavigation } from "react-router";
import type { components } from "../api/schema";
import { localTime } from "../lib/local-time";
import type { WorkspacePages } from "../lib/workspace-pages";
import { WorkspacePager } from "./workspace-pager";
import { Fields, ReviewDetails, ReviewPhoto } from "./review";
type S = components["schemas"];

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

export function TravelerReviews({
  workspace,
  csrf,
  pages,
}: {
  workspace: S["Workspace"];
  csrf: string;
  pages: WorkspacePages;
}) {
  const { eligible, invitations, written } = workspace;
  const reminders = new Map(
    invitations.map((row) => [row.booking_id, row.reminder]),
  );
  const showWritten = written.length > 0 || !!pages.written;
  return (
    <div
      className={showWritten ? "traveler-reviews" : "traveler-reviews single"}
    >
      <section className="account-card" id="reviews" tabIndex={-1}>
        <h2>Reviews you can write</h2>
        {eligible.length === 0 && (
          <p className="section-note">
            {pages.eligible
              ? "You have no more trips to review here."
              : "Completed services you can review will appear here."}
          </p>
        )}
        {eligible.map(({ booking_id: id, title, service_end: end }) => (
          <details className="review-visit" key={id}>
            <summary>
              {title}
              <span>
                Ended <time dateTime={end}>{localTime(end)}</time>
              </span>
              {reminders.has(id) && (
                <span>
                  {reminders.get(id) ? "Review reminder" : "Review invitation"}
                </span>
              )}
            </summary>
            <Link className="text-link" to={"/bookings/" + id}>
              View booking
            </Link>
            <ReviewForm booking={id} csrf={csrf} />
          </details>
        ))}
        <WorkspacePager
          list="eligible"
          pages={pages}
          next={workspace.next_eligible}
        />
      </section>
      {showWritten && (
        <section className="account-card" id="written" tabIndex={-1}>
          <h2>Your reviews</h2>
          {written.length === 0 && (
            <p className="section-note">
              There are no older reviews on this page.
            </p>
          )}
          {written.map((review) => (
            <article className="written-review" key={review.id}>
              <div className="wrap-actions">
                <h3>
                  <Link to={"/bookings/" + review.booking_id}>
                    {review.booking_title}
                  </Link>
                </h3>
                <span className="review-state">{review.state}</span>
              </div>
              <ReviewDetails review={review} />
              {review.can_edit && (
                <details>
                  <summary>Edit review</summary>
                  <ReviewForm
                    booking={review.booking_id ?? ""}
                    csrf={csrf}
                    review={review}
                  />
                </details>
              )}
              {review.state !== "withdrawn" && (
                <details>
                  <summary>Withdraw review</summary>
                  <p>
                    Withdrawing removes your review and its photos from public
                    view. You can’t publish another review for this booking.
                  </p>
                  <Form method="post">
                    <Fields
                      intent="withdraw"
                      booking={review.booking_id ?? undefined}
                      csrf={csrf}
                    />
                    <button className="danger">Withdraw permanently</button>
                  </Form>
                </details>
              )}
            </article>
          ))}
          <WorkspacePager
            list="written"
            pages={pages}
            next={workspace.next_written}
          />
        </section>
      )}
    </div>
  );
}
