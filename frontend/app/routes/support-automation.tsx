import {
  Form,
  Link,
  data,
  useActionData,
  useLoaderData,
  useNavigation,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import {
  csrfCookie,
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

const api = "/api/v1/admin/support-automation";
const pakistanTime = new Intl.DateTimeFormat("en-PK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Karachi",
});

export const headers = () => ({ "Cache-Control": "private, no-store" });

function errorMessage(status: number) {
  if (status === 401 || status === 403)
    return "Administrator access is required.";
  if (status === 409) return "A version is already scheduled for that time.";
  if (status === 422)
    return "Check the hours, response target, and activation time.";
  return "Support automation is temporarily unavailable.";
}

export async function loader({ request }: LoaderFunctionArgs) {
  const base = { csrf: csrfCookie(request), automation: null, error: null };
  try {
    const result = await identityRequest(request, api);
    if (!result.response.ok) {
      const status = result.response.status;
      return data({ ...base, error: errorMessage(status) }, { status });
    }
    return data({
      ...base,
      automation: (
        result.body as components["schemas"]["SupportAutomationResponse"]
      ).data,
    });
  } catch {
    return data({ ...base, error: errorMessage(503) }, { status: 503 });
  }
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const form = await readIdentityForm(request, 8192);
    const action = form.get("action");
    const activation = form.get("effective_at");
    if (
      action === "publish_rule" &&
      (!form.get("grace_minutes")?.trim() ||
        !["true", "false"].includes(form.get("enabled") ?? ""))
    )
      return data({ error: errorMessage(422) }, { status: 422 });
    if (activation && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(activation))
      return data({ error: errorMessage(422) }, { status: 422 });
    const base = {
      action,
      effective_at: activation ? activation + ":00+05:00" : null,
      reason: form.get("reason"),
    };
    const publication =
      action === "publish_policy"
        ? {
            ...base,
            opens_at: form.get("opens_at"),
            closes_at: form.get("closes_at"),
            first_response_minutes: Number(form.get("first_response_minutes")),
          }
        : action === "publish_rule"
          ? {
              ...base,
              enabled: form.get("enabled") === "true",
              grace_minutes: Number(form.get("grace_minutes")),
            }
          : null;
    if (!publication)
      return data({ error: errorMessage(422) }, { status: 422 });
    const result = await identityRequest(
      request,
      api,
      "POST",
      publication,
      false,
      form.get("csrf") ?? "",
    );
    const status = result.response.status;
    if (!result.response.ok)
      return data({ error: errorMessage(status) }, { status });
    return data({
      notice: (result.body as components["schemas"]["MessageResponse"]).data
        .message,
    });
  } catch {
    return data({ error: errorMessage(503) }, { status: 503 });
  }
}

function PublicationFields({ csrf }: { csrf: string }) {
  return (
    <>
      <input type="hidden" name="csrf" value={csrf} />
      <label className="field">
        Activation time in PKT
        <input type="datetime-local" name="effective_at" />
        <span>Leave blank to activate immediately.</span>
      </label>
      <label className="field">
        Publication reason
        <textarea name="reason" minLength={3} maxLength={800} required />
      </label>
    </>
  );
}

function Timestamp({ value }: { value: string }) {
  return (
    <time dateTime={value}>{pakistanTime.format(new Date(value))} PKT</time>
  );
}

export default function SupportAutomation() {
  const { automation, csrf, error } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  const actionError = result && "error" in result ? result.error : null;
  return (
    <main id="main" tabIndex={-1} className="account-shell space-y-4">
      <nav aria-label="Support administration" className="flex flex-wrap gap-4">
        <Link className="underline" to="/admin/operations">
          Operations
        </Link>
        <Link className="underline" to="/staff/tickets">
          Support tickets
        </Link>
        <Link className="underline" to="/admin/audit?category=settings">
          Settings audit
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold">Support automation</h1>
      {(error || actionError) && <p role="alert">{error || actionError}</p>}
      {result && "notice" in result && <p role="status">{result.notice}</p>}
      {automation && (
        <>
          <section className="account-card space-y-3">
            <h2>First-response policies</h2>
            {automation.policies.length === 0 ? (
              <p>No policy has been published.</p>
            ) : (
              <ul>
                {automation.policies.map((policy) => (
                  <li key={policy.version}>
                    Version {policy.version}
                    {policy.active ? " (active)" : ""} ·{" "}
                    {policy.opens_at.slice(0, 5)}–{policy.closes_at.slice(0, 5)}{" "}
                    weekdays PKT · {policy.first_response_minutes} business
                    minutes · <Timestamp value={policy.effective_at} />
                  </li>
                ))}
              </ul>
            )}
            {csrf && (
              <Form method="post" className="account-form">
                <label className="field">
                  Weekday opening time in PKT
                  <input type="time" name="opens_at" required />
                </label>
                <label className="field">
                  Weekday closing time in PKT
                  <input type="time" name="closes_at" required />
                </label>
                <label className="field">
                  First-response target in business minutes
                  <input
                    type="number"
                    name="first_response_minutes"
                    min={1}
                    max={10080}
                    required
                  />
                </label>
                <PublicationFields csrf={csrf} />
                <button name="action" value="publish_policy" disabled={busy}>
                  Publish policy version
                </button>
              </Form>
            )}
          </section>
          <section className="account-card space-y-3">
            <h2>Escalation rules</h2>
            {automation.rules.length === 0 ? (
              <p>No rule has been published.</p>
            ) : (
              <ul>
                {automation.rules.map((rule) => (
                  <li key={rule.version}>
                    Version {rule.version}
                    {rule.active ? " (active)" : ""} ·{" "}
                    {rule.enabled
                      ? "Raise overdue normal tickets to high"
                      : "Escalation disabled"}{" "}
                    · {rule.grace_minutes} elapsed minutes of grace ·{" "}
                    <Timestamp value={rule.effective_at} />
                  </li>
                ))}
              </ul>
            )}
            {csrf && (
              <Form method="post" className="account-form">
                <label className="field">
                  Escalation
                  <select name="enabled">
                    <option value="false">Disabled</option>
                    <option value="true">Enabled</option>
                  </select>
                </label>
                <label className="field">
                  Grace period in elapsed minutes
                  <input
                    type="number"
                    name="grace_minutes"
                    min={0}
                    max={1440}
                    defaultValue={0}
                    required
                  />
                </label>
                <PublicationFields csrf={csrf} />
                <button name="action" value="publish_rule" disabled={busy}>
                  Publish rule version
                </button>
              </Form>
            )}
          </section>
          <section className="account-card space-y-3">
            <h2>Preview active escalation rule</h2>
            {automation.candidates.length === 0 ? (
              <p>No tickets qualify for the next batch.</p>
            ) : (
              <ul>
                {automation.candidates.map((candidate) => (
                  <li key={candidate.ticket_id}>
                    <Link
                      className="underline"
                      to={`/staff/tickets/${candidate.ticket_id}`}
                    >
                      Ticket {candidate.ticket_id}
                    </Link>{" "}
                    · Rule {candidate.rule_version}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="account-card space-y-3">
            <h2>Recent escalations</h2>
            {automation.executions.length === 0 ? (
              <p>No escalations have run.</p>
            ) : (
              <ul>
                {automation.executions.map((execution) => (
                  <li key={execution.ticket_id}>
                    <Link
                      className="underline"
                      to={`/staff/tickets/${execution.ticket_id}`}
                    >
                      Ticket {execution.ticket_id}
                    </Link>{" "}
                    · Rule {execution.rule_version} ·{" "}
                    <Timestamp value={execution.executed_at} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
