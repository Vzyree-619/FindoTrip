import type { components } from "../api/schema";
import { localDay } from "../lib/local-time";
type S = components["schemas"];

export function Fields({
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

export function ReviewPhoto({ id }: { id: string }) {
  return (
    <a href={`/api/v1/media/${id}`}>
      <img
        width="96"
        height="96"
        className="h-24 w-24 rounded object-cover"
        alt="Guest review photo"
        src={`/api/v1/media/${id}?variant=thumbnail`}
        loading="lazy"
      />
    </a>
  );
}

export function ReviewDetails({ review }: { review: S["Review"] }) {
  return (
    <>
      <p>
        <strong>{review.author}</strong> ·{" "}
        <time dateTime={review.created_at}>{localDay(review.created_at)}</time>
      </p>
      <dl className="review-scores">
        {[
          ["Quality", review.quality],
          ["Communication", review.communication],
          ["Value", review.value_score],
        ].map(([name, score]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{score}/5</dd>
          </div>
        ))}
      </dl>
      <p className="whitespace-pre-wrap">{review.body}</p>
      {review.photo_ids.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {review.photo_ids.map((id) => (
            <ReviewPhoto key={id} id={id} />
          ))}
        </div>
      )}
      {review.reply && (
        <p className="provider-response">
          <strong>Provider reply</strong> {review.reply}
        </p>
      )}
    </>
  );
}
