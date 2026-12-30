import { useEffect, useRef } from "react";
import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { Arrow } from "../components/brand";
import { readAuditPage } from "../lib/admin-audit.server";
import {
  AuditFilters,
  AppliedFilters,
  categoryTitle,
} from "../components/audit-filters";
import { auditLink, type AuditFields } from "../lib/audit-page";
import { localTime } from "../lib/local-time";
import styles from "../styles/audit.css?url";

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "private, no-store" });
export const links = () => [{ rel: "stylesheet", href: styles }];
export const meta = () => [{ title: "Audit history · FindoTrip" }];
export async function loader({ request }: LoaderFunctionArgs) {
  const result = await readAuditPage(request);
  return data(result, { status: result.status, headers: headers() });
}

function AuditRow({
  event,
  fields,
}: {
  event: S["AuditEvent"];
  fields: AuditFields;
}) {
  const name =
    event.inquiry_status === "closed"
      ? "Inquiry closed"
      : event.inquiry_status === "new"
        ? "Inquiry reopened"
        : event.action.replaceAll("_", " ");
  const actor = event.actor_id ?? "system";
  return (
    <li className="audit-event" data-group={event.category}>
      <div className="audit-meta">
        <span>{categoryTitle(event.category)}</span>
        <time dateTime={event.created_at}>{localTime(event.created_at)}</time>
      </div>
      <div className="audit-action">
        <h3>{name}</h3>
        <span>#{event.id}</span>
      </div>
      <div className="audit-links">
        {event.actor_id ? (
          <Link to={"/admin/accounts/" + encodeURIComponent(event.actor_id)}>
            Actor {event.actor_display_name ?? event.actor_id}
          </Link>
        ) : (
          <span>System action</span>
        )}
        {actor !== fields.actor && (
          <Link to={auditLink(fields, { actor })}>
            Filter by actor
            <span className="sr-only"> for event {event.id}</span>
          </Link>
        )}
      </div>
      <div className="audit-subject">
        Subject{" "}
        {fields.subject === event.subject_id ? (
          <code>{event.subject_id}</code>
        ) : (
          <Link to={auditLink(fields, { subject: event.subject_id })}>
            <span className="sr-only">Filter by subject </span>
            <code>{event.subject_id}</code>
          </Link>
        )}
      </div>
    </li>
  );
}

export default function AdminAudit() {
  const result = useLoaderData<typeof loader>();
  const { fields, before, status, page, error, exportUrl } = result;
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const previous = useRef(result);
  useEffect(() => {
    if (result !== previous.current) {
      previous.current = result;
      if (error) feedback.current?.focus();
      else heading.current?.focus();
    }
  }, [result, error]);
  const active = Object.values(fields).some(Boolean);
  const count = page?.events.length ?? 0;
  return (
    <main id="main" tabIndex={-1} className="audit space-y-5">
      <div className="page-heading">
        <div>
          <h1>Audit history</h1>
          <p>
            {page
              ? "Updated " + localTime(page.as_of)
              : "Selected account and marketplace actions"}
          </p>
        </div>
        {exportUrl && (
          <a href={exportUrl} className="action secondary">
            Export this page as CSV
          </a>
        )}
      </div>
      {error && (
        <p className="notice" role="alert" ref={feedback} tabIndex={-1}>
          {error}{" "}
          {status === 401 ? (
            <Link className="underline" to="/login">
              Sign in
            </Link>
          ) : status === 403 ? (
            <Link className="underline" to="/workspace">
              Return to workspace
            </Link>
          ) : status === 422 ? (
            <Link className="underline" to="/admin/audit">
              Reset filters
            </Link>
          ) : (
            <Link
              className="underline"
              reloadDocument
              to={auditLink(fields, {}, before)}
            >
              Retry
            </Link>
          )}
        </p>
      )}
      {page && (
        <div className="audit-grid">
          <AuditFilters
            key={auditLink(fields, {}, before)}
            fields={fields}
            groups={page.groups}
          />
          <section
            className="account-card audit-feed"
            aria-labelledby="audit-events-title"
          >
            <div className="section-heading">
              <h2 id="audit-events-title" tabIndex={-1} ref={heading}>
                {before
                  ? "Older events"
                  : active
                    ? "Matching events"
                    : "Recent events"}
              </h2>
              <span>
                {count} {count === 1 ? "event" : "events"}
                {page.next_before ? " on this page" : ""}
              </span>
            </div>
            <p>
              Newest records first. Select a subject to follow its history.
              Private notes stay out of this feed and the CSV.
            </p>
            {active && <AppliedFilters fields={fields} />}
            {count === 0 ? (
              <div className="audit-empty">
                <h3>No matching events</h3>
                <p>
                  {active
                    ? "Clear a filter or widen the date range."
                    : "Recorded actions will appear here."}
                </p>
                {active && (
                  <Link className="text-link" to="/admin/audit">
                    Show all events <Arrow />
                  </Link>
                )}
              </div>
            ) : (
              <ol className="audit-timeline">
                {page.events.map((event) => (
                  <AuditRow key={event.id} fields={fields} event={event} />
                ))}
              </ol>
            )}
            {(before || page.next_before) && (
              <nav className="audit-pages" aria-label="Audit history pages">
                {before && (
                  <Link to={auditLink(fields)} className="text-link">
                    <Arrow back />
                    Latest events
                  </Link>
                )}
                {page.next_before && (
                  <Link
                    to={auditLink(fields, {}, page.next_before)}
                    className="text-link"
                  >
                    Older events
                    <Arrow />
                  </Link>
                )}
              </nav>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
