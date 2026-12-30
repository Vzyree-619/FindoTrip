import {
  data,
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { action, message } from "../lib/workspace.server";
import { ApiResponseError } from "../lib/api-client";
import { csrfCookie } from "../lib/identity.server";
import { serverClient } from "../lib/client.server";
import { useViewer } from "../root";
import { Arrow } from "../components/brand";
import { Fields, ReviewDetails } from "../components/review";
import { useFeedbackFocus } from "../lib/feedback-focus";
import styles from "../styles/reviews.css?url";
export { action };
export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader({ params, request }: LoaderFunctionArgs) {
  const client = serverClient();
  const id = params.id!;
  const csrf = csrfCookie(request);
  try {
    const [{ data: listing }, { data: reviews }] = await Promise.all([
      client.listing(id),
      client.reviews(id),
    ]);
    const { title, city, kind, rating, rating_count, media_ids } = listing;
    return data(
      {
        id,
        csrf,
        listing: {
          title,
          city,
          kind,
          rating,
          rating_count,
          image: media_ids[0],
        },
        reviews,
        error: null,
      },
      { headers: headers() },
    );
  } catch (e) {
    const status =
      e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
    return data(
      { id, csrf, listing: null, reviews: [], error: message(status) },
      { status, headers: headers() },
    );
  }
}
export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const listing = data?.listing;
  return [
    {
      title: listing
        ? "Guest reviews of " + listing.title + " · FindoTrip"
        : "Guest reviews · FindoTrip",
    },
    ...(listing
      ? [
          {
            name: "description",
            content:
              "Read guest feedback on " +
              listing.title +
              " in " +
              listing.city +
              ", with ratings for quality, communication and value.",
          },
        ]
      : []),
  ];
};
export default function ListingReviews() {
  const { listing, id, csrf, reviews, error } = useLoaderData<typeof loader>();
  const viewer = useViewer();
  const status = useActionData<typeof action>();
  const issue = error || (status && "error" in status && status.error);
  const feedback = useFeedbackFocus<HTMLParagraphElement>(status);
  const busy = useNavigation().state !== "idle";
  return (
    <main id="main" tabIndex={-1} className="page-width public-reviews">
      <Link className="text-link" to={listing ? "/listings/" + id : "/catalog"}>
        <Arrow back />
        {listing ? "Back to listing" : "Explore listings"}
      </Link>
      <h1>Guest reviews</h1>
      {status || issue ? (
        <p
          className="notice"
          role={issue ? "alert" : "status"}
          ref={feedback}
          tabIndex={-1}
        >
          {issue || "Your report has been sent for review."}
        </p>
      ) : null}
      {listing && (
        <div className="public-feedback">
          <section className="account-card related-listing">
            {listing.image && (
              <img
                width="340"
                height="200"
                src={"/api/v1/media/" + listing.image + "?variant=card"}
                alt=""
              />
            )}
            <div>
              <p>{listing.city}</p>
              <h2>
                <Link to={"/listings/" + id}>{listing.title}</Link>
              </h2>
              {listing.rating_count > 0 && (
                <p>
                  <strong>{listing.rating}/5</strong> · {listing.rating_count}{" "}
                  {listing.rating_count === 1 ? "review" : "reviews"}
                </p>
              )}
              <Link className="action" to={"/availability/" + id}>
                Check availability <Arrow />
              </Link>
              {viewer ? (
                <Form method="post">
                  <Fields intent="save" csrf={csrf} />
                  <input type="hidden" name="listing" value={id} />
                  <button className="secondary" disabled={busy}>
                    Save to favorites
                  </button>
                </Form>
              ) : (
                <Link to="/login" className="text-link">
                  Sign in to save this listing
                </Link>
              )}
            </div>
          </section>
          <section className="review-stack">
            <h2>
              {reviews.length ? "Recent reviews" : "No guest reviews yet"}
            </h2>
            <p>Only travelers who completed a booking can leave a review.</p>
            {reviews.map((r) => (
              <article className="account-card guest-review" key={r.id}>
                <ReviewDetails review={r} />
                {viewer && (
                  <details>
                    <summary>Report this review</summary>
                    <Form method="post" className="account-form">
                      <Fields intent="report" booking={r.id} csrf={csrf} />
                      <label className="field">
                        Reason
                        <textarea
                          name="reason"
                          required
                          minLength={3}
                          maxLength={400}
                        />
                      </label>
                      <button disabled={busy}>Send report</button>
                    </Form>
                  </details>
                )}
              </article>
            ))}
          </section>
        </div>
      )}
    </main>
  );
}
