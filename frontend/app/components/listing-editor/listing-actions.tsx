import { Form } from "react-router";
import type { Listing } from "../../lib/listing";
import { Field } from "./fields";
const labels: Record<string, string> = {
  submit: "Submit for review",
  approved: "Approve listing",
  changes_requested: "Request changes",
  rejected: "Reject listing",
  publish: "Publish listing",
  unpublish: "Unpublish listing",
  feature: "Feature listing",
  unfeature: "Remove from featured",
};
export function Transition({
  l,
  csrf,
  review = false,
  disabled = false,
}: {
  l: Listing;
  csrf: string;
  review?: boolean;
  disabled?: boolean;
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
    <Form method="post" className="account-form listing-actions">
      <input type="hidden" name="intent" value="transition" />
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="id" value={l.id} />
      <input type="hidden" name="revision" value={l.revision} />
      {review && <Field name="reason" label="Reason for change" />}
      {actions.map((a) =>
        a === "archive" ? (
          <details key={a} className="archive-listing">
            <summary>Archive listing</summary>
            <p>
              This removes {l.title} from the catalog. An archived listing
              cannot be edited or republished.
            </p>
            <button disabled={disabled} name="action" value="archive">
              Confirm archive
            </button>
          </details>
        ) : (
          <button disabled={disabled} key={a} name="action" value={a}>
            {review && a === "unpublish"
              ? "Unpublish and request changes"
              : labels[a]}
          </button>
        ),
      )}
    </Form>
  );
}
export function ListingHistory({ l }: { l: Listing }) {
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
