import { AdminNavigation } from "../lib/admin-navigation";
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { useFeedbackFocus } from "../lib/feedback-focus";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

const endpoint = "/api/v1/admin/settings";
const pauseControls = [
  {
    key: "booking_holds_paused",
    heading: "New booking holds",
    label: "new holds",
  },
  {
    key: "registration_paused",
    heading: "Account registration",
    label: "registration",
  },
  {
    key: "listing_submissions_paused",
    heading: "Listing submissions",
    label: "submissions",
  },
  {
    key: "inquiry_alerts_paused",
    heading: "Inquiry email alerts",
    label: "inquiry email alerts",
  },
] as const;

const historyLabels: Record<string, string> = {
  booking_holds_paused: "New booking holds paused",
  booking_holds_resumed: "New booking holds resumed",
  booking_hold_duration_changed: "Hold duration changed",
  registration_paused: "Registration paused",
  registration_resumed: "Registration resumed",
  listing_submissions_paused: "Listing submissions paused",
  listing_submissions_resumed: "Listing submissions resumed",
  inquiry_alerts_paused: "Inquiry alerts paused",
  inquiry_alerts_resumed: "Inquiry alerts resumed",
  active_session_limit_changed: "Active session limit changed",
};
export const headers = () => ({ "Cache-Control": "no-store" });

function message(status: number) {
  switch (status) {
    case 401:
      return "Sign in to view platform settings.";
    case 403:
      return "Administrator access is required.";
    case 409:
      return "The setting has already changed. Review its current state and try again.";
    case 400:
    case 422:
      return "Check the setting and reason, then try again.";
    default:
      return "Platform settings are temporarily unavailable.";
  }
}

export async function loader({ request }: LoaderFunctionArgs) {
  const csrf = csrfCookie(request);
  try {
    const { response, body } = await identityRequest(request, endpoint);
    if (response.ok) {
      return data({
        csrf,
        settings: (body as components["schemas"]["PlatformSettingsResponse"])
          .data,
        error: null,
      });
    }
    return data(
      { csrf, settings: null, error: message(response.status) },
      { status: response.status },
    );
  } catch {
    return data({ csrf, settings: null, error: message(503) }, { status: 503 });
  }
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const form = await readIdentityForm(request, 32768);
    const template = form.get("email_template");
    if (template !== null) {
      if (template !== "verify" && template !== "reset")
        return data({ error: message(422) }, { status: 422 });
      const { response } = await identityRequest(
        request,
        `/api/v1/admin/email-templates/${template}`,
        "POST",
        {
          expected_revision: Number(form.get("revision")),
          subject: form.get("subject"),
          introduction: form.get("introduction") ?? "",
          reason: form.get("reason"),
        },
        false,
        form.get("csrf") ?? "",
      );
      if (response.ok) return redirect("/admin/settings#account-emails", 303);
      return data(
        { error: message(response.status) },
        { status: response.status },
      );
    }
    const next = form.get("paused");
    const control = form.get("control") ?? "booking_holds_paused";
    const duration = form.get("duration");
    const sessionLimit = form.get("session_limit");
    let change;
    if (
      duration === null &&
      sessionLimit === null &&
      pauseControls.some(({ key }) => key === control) &&
      (next === "true" || next === "false")
    ) {
      change = { [control]: next === "true" };
    } else if (
      next === null &&
      sessionLimit === null &&
      duration &&
      /^(?:[5-9]|[12][0-9]|30)$/.test(duration)
    ) {
      change = { booking_hold_minutes: Number(duration) };
    } else if (
      next === null &&
      duration === null &&
      sessionLimit &&
      /^(?:[1-9]|1[0-9]|20)$/.test(sessionLimit)
    ) {
      change = { active_session_limit: Number(sessionLimit) };
    } else {
      return data({ error: message(422) }, { status: 422 });
    }
    const { response } = await identityRequest(
      request,
      endpoint,
      "POST",
      {
        ...change,
        expected_revision: Number(form.get("revision")),
        reason: form.get("reason"),
      },
      false,
      form.get("csrf") ?? "",
    );
    if (response.ok) return redirect("/admin/settings", 303);
    return data(
      { error: message(response.status) },
      { status: response.status },
    );
  } catch {
    return data({ error: message(503) }, { status: 503 });
  }
}

export default function PlatformSettings() {
  const { csrf, settings, error } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const busy = useNavigation().state !== "idle";
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-5 px-6 py-8"
    >
      {settings && <AdminNavigation />}
      <h1 className="text-3xl font-semibold">Platform settings</h1>
      {(error ?? result?.error) && (
        <p ref={feedback} tabIndex={-1} className="notice" role="alert">
          {error ?? result?.error}
        </p>
      )}
      {settings && (
        <>
          {pauseControls.map(({ key, heading, label }) => (
            <section className="account-card space-y-4" key={key}>
              <h2 className="text-xl font-semibold">{heading}</h2>
              <p>
                Status:{" "}
                {settings[key]
                  ? "Paused"
                  : key === "inquiry_alerts_paused"
                    ? "Enabled"
                    : "Open"}
              </p>
              {key === "inquiry_alerts_paused" && (
                <>
                  <p>
                    Inquiries still appear in the staff queue while their email
                    alerts are paused.
                  </p>
                  {!settings.integrations.inquiry_alerts_configured && (
                    <p>No inquiry alert recipient is configured.</p>
                  )}
                </>
              )}
              {key === "booking_holds_paused" && (
                <p>
                  Existing bookings can still be managed while new holds are
                  paused.
                </p>
              )}

              <Form
                method="post"
                className="account-form"
                key={settings.revision}
              >
                <input type="hidden" name="csrf" value={csrf} />
                <input
                  type="hidden"
                  name="revision"
                  value={settings.revision}
                />
                <input type="hidden" name="control" value={key} />
                <input
                  type="hidden"
                  name="paused"
                  value={String(!settings[key])}
                />
                <label className="field">
                  Reason for change
                  <textarea
                    name="reason"
                    required
                    minLength={3}
                    maxLength={800}
                    rows={3}
                  />
                </label>
                <button disabled={busy}>
                  {settings[key] ? "Resume " + label : "Pause " + label}
                </button>
              </Form>
            </section>
          ))}
          <section className="account-card space-y-4">
            <h2 className="text-xl font-semibold">Booking hold duration</h2>
            <p>
              Changes apply to new holds. A hold may still expire at the service
              start time.
            </p>
            <Form
              method="post"
              className="account-form"
              key={settings.revision}
            >
              <input type="hidden" name="csrf" value={csrf} />
              <input type="hidden" name="revision" value={settings.revision} />
              <label className="field">
                Duration in minutes
                <input
                  name="duration"
                  type="number"
                  min={5}
                  max={30}
                  step={1}
                  required
                  defaultValue={settings.booking_hold_minutes}
                />
              </label>
              <label className="field">
                Reason for change
                <textarea
                  name="reason"
                  required
                  minLength={3}
                  maxLength={800}
                  rows={3}
                />
              </label>
              <button disabled={busy}>Save hold duration</button>
            </Form>
          </section>
          <section className="account-card space-y-4">
            <h2 className="text-xl font-semibold">Active sign-in sessions</h2>
            <p>
              The limit applies across web and mobile. On the next sign-in, the
              oldest active sessions above the limit are signed out.
            </p>
            <Form
              method="post"
              className="account-form"
              key={settings.revision}
            >
              <input type="hidden" name="csrf" value={csrf} />
              <input type="hidden" name="revision" value={settings.revision} />
              <label className="field">
                Maximum active sessions per account
                <input
                  type="number"
                  name="session_limit"
                  min={1}
                  max={20}
                  step={1}
                  defaultValue={settings.active_session_limit}
                  required
                />
              </label>
              <label className="field">
                Reason for change
                <textarea
                  name="reason"
                  rows={2}
                  minLength={3}
                  maxLength={800}
                  required
                />
              </label>
              <button disabled={busy}>Save session limit</button>
            </Form>
          </section>
          <section className="account-card space-y-4" id="account-emails">
            <h2 className="text-xl font-semibold">Account email templates</h2>
            <p>
              Every message includes the account link, single-use token, and
              expiry instructions.
            </p>
            {settings.email_templates.map((template) => (
              <Form
                method="post"
                className="account-form"
                key={`${template.kind}-${template.revision}`}
              >
                <h3>
                  {template.kind === "verify"
                    ? "Verify email address"
                    : "Reset password"}
                </h3>
                <input type="hidden" name="csrf" value={csrf} />
                <input
                  type="hidden"
                  name="email_template"
                  value={template.kind}
                />
                <input
                  type="hidden"
                  name="revision"
                  value={template.revision}
                />
                <label className="field">
                  Subject
                  <input
                    name="subject"
                    defaultValue={template.subject}
                    minLength={3}
                    maxLength={120}
                    required
                  />
                </label>
                <label className="field">
                  Additional instructions
                  <textarea
                    name="introduction"
                    rows={3}
                    maxLength={1000}
                    defaultValue={template.introduction}
                  />
                </label>
                <label className="field">
                  Reason for change
                  <textarea
                    name="reason"
                    rows={2}
                    minLength={3}
                    maxLength={800}
                    required
                  />
                </label>
                <button disabled={busy}>Save email template</button>
              </Form>
            ))}
          </section>
          <section className="account-card space-y-3">
            <h2 className="text-xl font-semibold">Runtime integrations</h2>
            <dl>
              <dt>Stripe test checkout</dt>
              <dd>
                {settings.integrations.stripe_test_checkout_configured
                  ? "Configured"
                  : "Unavailable"}
              </dd>
              <dt>Account email</dt>
              <dd>
                {settings.integrations.email_delivery_configured
                  ? "Delivery provider configured"
                  : "Development mailbox"}
              </dd>
              <dt>Media storage</dt>
              <dd>
                {settings.integrations.media_object_storage_configured
                  ? "Private object storage"
                  : "Local filesystem"}
              </dd>
            </dl>
          </section>
          <section className="account-card space-y-3">
            <h2 className="text-xl font-semibold">Recent changes</h2>
            {settings.history.length === 0 && <p>No changes recorded.</p>}
            <ol className="space-y-3">
              {settings.history.map((event, i) => (
                <li key={i}>
                  <p>
                    {historyLabels[event.action] ?? event.action} ·{" "}
                    <time dateTime={event.created_at}>
                      {event.created_at.slice(0, 10)}
                    </time>
                  </p>
                  <p className="break-words">{event.reason}</p>
                  {event.actor_id && (
                    <Link
                      className="underline"
                      to={`/admin/accounts/${event.actor_id}`}
                    >
                      Administrator account
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
