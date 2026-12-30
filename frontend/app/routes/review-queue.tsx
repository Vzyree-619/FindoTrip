import {
  Form,
  Link,
  data,
  useActionData,
  useLoaderData,
  useNavigation,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "react-router";
import { Arrow } from "../components/brand";
import { Fields, ReviewDetails } from "../components/review";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { action, message } from "../lib/workspace.server";
import { ApiResponseError } from "../lib/api-client";
import { serverClient } from "../lib/client.server";
import { csrfCookie } from "../lib/identity.server";
import styles from "../styles/reviews.css?url";

export { action };
export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  {
    title:
      (data?.staff ? "Review moderation" : "Reviews on your listings") +
      " · FindoTrip",
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const staff = url.pathname.toLowerCase().startsWith("/admin/");
  const filter =
    url.searchParams.get("filter") ?? (staff ? "pending" : "unanswered");
  const after = url.searchParams.get("after") ?? undefined;
  const client = serverClient(request);
  const base = { staff, filter, after, csrf: csrfCookie(request) };
  const failure = (status: number, error: string) =>
    data(
      { ...base, error, page: null, signIn: status === 401 },
      { status, headers: headers() },
    );
  const invalid = () => failure(422, "Choose a valid review queue and page.");
  if (
    ["filter", "after"].some((key) => url.searchParams.getAll(key).length > 1)
  )
    return invalid();
  try {
    const response = staff
      ? filter === "pending" || filter === "hidden"
        ? await client.adminReviews(filter, after)
        : null
      : filter === "unanswered" || filter === "replied" || filter === "all"
        ? await client.providerReviews(filter, after)
        : null;
    return response
      ? data(
          { ...base, error: null, signIn: false, page: response.data },
          { headers: headers() },
        )
      : invalid();
  } catch (e) {
    const status =
      e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
    return status === 422 ? invalid() : failure(status, message(status));
  }
}

const queues = {
  pending: [
    "Pending reports",
    "New reports on guest reviews will appear here. The oldest report comes first.",
  ],
  hidden: [
    "Hidden",
    "Hidden reviews will appear here for further review or restoration.",
  ],
  unanswered: [
    "Awaiting reply",
    "You have no guest reviews waiting for a reply.",
  ],
  replied: [
    "Answered",
    "Your replies will appear here. You can update them later.",
  ],
  all: [
    "All visible",
    "Feedback will appear here once a guest reviews a completed booking.",
  ],
};

export default function ReviewQueue() {
  const { staff, filter, after, page, csrf, error, signIn } =
    useLoaderData<typeof loader>();
  const state = useActionData<typeof action>();
  const result = state && "intent" in state ? state.intent : null;
  const issue = error || (state && "error" in state && state.error);
  const feedback = useFeedbackFocus<HTMLParagraphElement>(state);
  const busy = useNavigation().state !== "idle";
  const tabs = staff
    ? (["pending", "hidden"] as const)
    : (["unanswered", "replied", "all"] as const);
  const start = staff ? "/admin/reviews" : "/manage/reviews";
  const next = page?.next_after;
  return (
    <main id="main" tabIndex={-1} className="review-queue">
      <div className="page-heading">
        <div>
          <h1>{staff ? "Review moderation" : "Reviews on your listings"}</h1>
          <p>
            {staff
              ? "Review guest feedback and record the reason for each decision."
              : "Replies appear publicly below the guest’s review. Keep booking and contact details private."}
          </p>
        </div>
        {staff && page && (
          <Link className="text-link" to="/admin/audit?category=moderation">
            Moderation history <Arrow />
          </Link>
        )}
      </div>
      {page && (
        <nav className="review-filters" aria-label="Review filters">
          {tabs.map((key) => (
            <Link
              key={key}
              to={"?filter=" + key}
              aria-current={key === filter ? "page" : undefined}
            >
              {queues[key][0]}
            </Link>
          ))}
        </nav>
      )}
      {(issue || result) && (
        <p
          className="notice"
          role={issue ? "alert" : "status"}
          ref={feedback}
          tabIndex={-1}
        >
          {issue ||
            (result === "reply"
              ? "Reply saved."
              : result === "hide"
                ? "Review hidden."
                : result === "restore"
                  ? "Review restored."
                  : "Pending reports dismissed.")}{" "}
          {signIn ? (
            <Link className="underline" to="/login">
              Sign in
            </Link>
          ) : (
            error && (
              <Link className="underline" to={start}>
                Return to the first page
              </Link>
            )
          )}
        </p>
      )}
      {page && (
        <div className="review-stack">
          {after && (
            <Link className="text-link" to={"?filter=" + filter}>
              <Arrow back /> First page
            </Link>
          )}
          {page.items.length === 0 && (
            <section className="account-card empty-state">
              <h2>{after ? "No more reviews" : "No reviews in this queue"}</h2>
              <p>
                {after
                  ? "Return to the first page to check for updates."
                  : queues[filter as keyof typeof queues][1]}
              </p>
            </section>
          )}
          {page.items.map(({ title, review: r }) => (
            <article key={r.id} className="account-card queue-review">
              <div className="guest-review">
                <div className="section-heading">
                  <h2>{title}</h2>
                  {staff && <span className="review-state">{r.state}</span>}
                </div>
                <ReviewDetails review={r} />
              </div>
              {staff ? (
                <div className="review-action">
                  <h3>
                    {r.reports} pending {r.reports === 1 ? "report" : "reports"}
                  </h3>
                  {r.reports > 0 && (
                    <ul>
                      {r.report_reasons.map((reason, i) => (
                        <li key={i}>{reason}</li>
                      ))}
                    </ul>
                  )}
                  {r.reports > r.report_reasons.length && (
                    <p>
                      Showing the earliest {r.report_reasons.length} reports. A
                      decision applies to all pending reports for this review.
                    </p>
                  )}
                  <Form method="post" className="account-form">
                    <input
                      type="hidden"
                      name="booking"
                      value={r.booking_id ?? ""}
                    />
                    <input type="hidden" name="csrf" value={csrf} />
                    <label className="field">
                      Moderation reason
                      <textarea
                        name="reason"
                        minLength={3}
                        maxLength={400}
                        required
                      />
                    </label>
                    <div className="wrap-actions">
                      {r.reports > 0 && (
                        <button
                          name="intent"
                          value="dismiss_reports"
                          disabled={busy}
                        >
                          Dismiss pending reports
                        </button>
                      )}
                      {r.state !== "withdrawn" && (
                        <button
                          name="intent"
                          value={r.state === "hidden" ? "restore" : "hide"}
                          className={r.state === "hidden" ? "" : "danger"}
                          disabled={busy}
                        >
                          {r.state === "hidden"
                            ? "Restore review"
                            : "Hide review"}
                        </button>
                      )}
                    </div>
                  </Form>
                </div>
              ) : (
                <Form className="account-form review-action" method="post">
                  <Fields
                    intent="reply"
                    booking={r.booking_id ?? ""}
                    csrf={csrf}
                  />
                  <label className="field">
                    Provider reply
                    <textarea
                      name="body"
                      minLength={2}
                      maxLength={2000}
                      required
                      defaultValue={r.reply ?? ""}
                    />
                  </label>
                  <button disabled={busy}>
                    {r.reply ? "Update reply" : "Save reply"}
                  </button>
                </Form>
              )}
            </article>
          ))}
          {next && (
            <Link
              rel="next"
              className="text-link"
              to={"?" + new URLSearchParams({ filter, after: next })}
            >
              More reviews <Arrow />
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
