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
import { serverClient } from "../lib/client.server";
import { ApiResponseError } from "../lib/api-client";
import { localTime } from "../lib/local-time";
import { SymbolIcon } from "../components/symbol";
import styles from "../styles/settings.css?url";
export const links = () => [{ rel: "stylesheet", href: styles }];
export const meta = () => [{ title: "Platform settings · FindoTrip" }];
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
  account_email_template_updated: "Account email template updated",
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
    const { data: settings } = await serverClient(request).platformSettings();
    return data(
      { settings, csrf, error: null, signIn: false },
      { headers: headers() },
    );
  } catch (e) {
    const status =
      e instanceof ApiResponseError && e.status >= 400 ? e.status : 503;
    return data(
      { csrf, settings: null, error: message(status), signIn: status === 401 },
      { status, headers: headers() },
    );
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

function SettingFields({ csrf, revision }: { csrf: string; revision: number }) {
  return (
    <>
      <input type="hidden" name="csrf" value={csrf} />
      <input type="hidden" name="revision" value={revision} />
    </>
  );
}
function Reason() {
  return (
    <label className="field">
      Reason for change
      <textarea name="reason" required minLength={3} maxLength={800} rows={2} />
    </label>
  );
}
const limits = [
  {
    name: "duration",
    key: "booking_hold_minutes",
    heading: "Booking hold duration",
    label: "Duration in minutes",
    min: 5,
    max: 30,
    unit: "minutes",
    button: "Save hold duration",
    help: "Applies to new holds. A hold can also expire when the service begins.",
  },
  {
    name: "session_limit",
    key: "active_session_limit",
    heading: "Active sign-in sessions",
    label: "Maximum active sessions per account",
    min: 1,
    max: 20,
    unit: "per account",
    button: "Save session limit",
    help: "The limit covers web and mobile. At the next sign-in the oldest extra sessions are signed out.",
  },
] as const;
const notes = {
  booking_holds_paused:
    "Existing bookings can still be managed while new holds are paused.",
  registration_paused:
    "Existing accounts can still sign in while new registration is paused.",
  listing_submissions_paused:
    "Pausing submissions stops providers sending listings for review.",
  inquiry_alerts_paused:
    "Inquiries remain in the staff queue while email alerts are paused.",
};

export default function PlatformSettings() {
  const { csrf, settings, error, signIn } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLParagraphElement>(result);
  const busy = useNavigation().state !== "idle";
  return (
    <main id="main" tabIndex={-1} className="platform-settings">
      <div className="page-heading">
        <div>
          <h1>Platform settings</h1>
          {settings && (
            <p>
              Revision {settings.revision} · Changes take effect when you save.
              Each change requires a reason.
            </p>
          )}
        </div>
        {settings && (
          <Link to="/admin/audit" className="action secondary">
            <SymbolIcon name="audit" /> Audit history
          </Link>
        )}
      </div>
      {(error ?? result?.error) && (
        <p ref={feedback} tabIndex={-1} className="notice" role="alert">
          {error ?? result?.error}{" "}
          {signIn && (
            <Link className="underline" to="/login">
              Sign in
            </Link>
          )}
        </p>
      )}
      {settings && (
        <div className="settings-grid">
          <div>
            <section className="account-card settings-panel">
              <h2>Service access</h2>
              {pauseControls.map(({ key, heading, label }) => {
                const paused = settings[key];
                const unconfigured =
                  key === "inquiry_alerts_paused" &&
                  !settings.integrations.inquiry_alerts_configured;
                return (
                  <details key={key + "-" + settings.revision}>
                    <summary>
                      <span>{heading}</span>
                      <strong
                        data-state={
                          paused
                            ? "paused"
                            : unconfigured
                              ? "unconfigured"
                              : "open"
                        }
                      >
                        {paused
                          ? "Paused"
                          : unconfigured
                            ? "No recipient"
                            : key === "inquiry_alerts_paused"
                              ? "Enabled"
                              : "Open"}
                      </strong>
                      <SymbolIcon name="down" size={17} />
                    </summary>
                    <p>{notes[key]}</p>
                    {unconfigured && (
                      <p>No inquiry alert recipient is configured.</p>
                    )}
                    <Form method="post" className="account-form">
                      <SettingFields csrf={csrf} revision={settings.revision} />
                      <input type="hidden" name="control" value={key} />
                      <input
                        type="hidden"
                        name="paused"
                        value={String(!paused)}
                      />
                      <Reason />
                      <button
                        className={paused ? "" : "danger"}
                        disabled={busy}
                      >
                        {(paused ? "Resume " : "Pause ") + label}
                      </button>
                    </Form>
                  </details>
                );
              })}
            </section>
            <section className="account-card settings-panel">
              <h2>Booking and account limits</h2>
              {limits.map(
                ({
                  key,
                  heading,
                  name,
                  label,
                  min,
                  max,
                  help,
                  button,
                  unit,
                }) => (
                  <details key={key + "-" + settings.revision}>
                    <summary>
                      <span>{heading}</span>
                      <strong>
                        {settings[key]} {unit}
                      </strong>
                      <SymbolIcon name="down" size={17} />
                    </summary>
                    <p>{help}</p>
                    <Form method="post" className="account-form">
                      <SettingFields csrf={csrf} revision={settings.revision} />
                      <label className="field">
                        {label} ({min}–{max})
                        <input
                          name={name}
                          type="number"
                          min={min}
                          max={max}
                          step={1}
                          defaultValue={settings[key]}
                          required
                        />
                      </label>
                      <Reason />
                      <button disabled={busy}>{button}</button>
                    </Form>
                  </details>
                ),
              )}
            </section>
            <section
              className="account-card settings-panel"
              id="account-emails"
            >
              <h2>Account email templates</h2>
              <p>
                Every message includes the account link, single-use token and
                expiry instructions.
              </p>
              {settings.email_templates.map((t) => (
                <details key={t.kind + "-" + t.revision}>
                  <summary>
                    <span>
                      {t.kind === "verify"
                        ? "Verify email address"
                        : "Reset password"}
                    </span>
                    <strong>Revision {t.revision}</strong>
                    <SymbolIcon name="down" size={17} />
                  </summary>
                  <Form method="post" className="account-form">
                    <SettingFields csrf={csrf} revision={t.revision} />
                    <input type="hidden" name="email_template" value={t.kind} />
                    <label className="field">
                      Subject
                      <input
                        name="subject"
                        defaultValue={t.subject}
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
                        defaultValue={t.introduction}
                      />
                    </label>
                    <Reason />
                    <button disabled={busy}>Save email template</button>
                  </Form>
                </details>
              ))}
            </section>
          </div>
          <div>
            <section className="account-card settings-runtime">
              <h2>Runtime integrations</h2>
              <dl>
                {[
                  [
                    "Stripe test checkout",
                    settings.integrations.stripe_test_checkout_configured
                      ? "Configured"
                      : "Unavailable",
                  ],
                  [
                    "Account email",
                    settings.integrations.email_delivery_configured
                      ? "Delivery provider configured"
                      : "Development mailbox",
                  ],
                  [
                    "Media storage",
                    settings.integrations.media_object_storage_configured
                      ? "Private object storage"
                      : "Local filesystem",
                  ],
                  [
                    "Inquiry alerts",
                    settings.integrations.inquiry_alerts_configured
                      ? "Recipient configured"
                      : "No recipient configured",
                  ],
                ].map(([name, status]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{status}</dd>
                  </div>
                ))}
              </dl>
              <Link to="/admin/operations" className="text-link">
                View operations
              </Link>
            </section>
            <section className="account-card settings-history">
              <h2>Recent changes</h2>
              {settings.history.length === 0 && <p>No changes recorded.</p>}
              <ol>
                {settings.history.map((event, i) => (
                  <li key={i}>
                    <strong>
                      {historyLabels[event.action] ??
                        event.action.replaceAll("_", " ")}
                    </strong>
                    <time dateTime={event.created_at}>
                      {localTime(event.created_at)}
                    </time>
                    <p>{event.reason}</p>
                    {event.actor_id && (
                      <Link
                        className="text-link"
                        to={
                          "/admin/accounts/" +
                          encodeURIComponent(event.actor_id)
                        }
                      >
                        Administrator account
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
