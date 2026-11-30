import { AdminNavigation } from "../lib/admin-navigation";
import {
  data,
  redirect,
  redirectDocument,
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { createApiClient, ApiResponseError } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";
import {
  identityRequest,
  publicOrigin,
  csrfCookie,
  readIdentityForm,
} from "../lib/identity.server";
type User = components["schemas"]["UserDto"];
type Enrollment = components["schemas"]["EnrollmentDto"];
type Session = components["schemas"]["SessionDto"];
export const meta = () => [{ title: "Your account · FindoTrip" }];
import { useFeedbackFocus } from "../lib/feedback-focus";

const socialProviders = [
  { id: "google", label: "Google", host: "accounts.google.com" },
  { id: "facebook", label: "Facebook", host: "www.facebook.com" },
] as const;

export const headers = () => ({ "Cache-Control": "no-store" });
export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const mode = url.pathname;
  const socialResult = url.searchParams.get("social");
  const client = createApiClient({
    origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
    cookie: request.headers.get("Cookie"),
  });
  let user: User | null = null;
  let sessions: Session[] = [];
  let enrollments: Enrollment[] = [];
  let queue: Enrollment[] = [];
  let unavailable = false;
  try {
    user = (await client.me()).data;
    if (user && mode === "/reset")
      return redirect("/account#change-password", { headers: headers() });
    if (user) {
      [sessions, enrollments] = await Promise.all([
        client.sessions().then((r) => r.data),
        client.enrollments().then((r) => r.data),
      ]);
      if (user.is_admin && mode === "/admin")
        queue = (await client.adminEnrollments()).data;
    }
  } catch (error) {
    if (!(error instanceof ApiResponseError && error.status === 401))
      unavailable = true;
    else user = null;
  }
  let social: (typeof socialProviders)[number][] = [];
  if (
    !unavailable &&
    ((!user && mode === "/login") || (user && mode === "/account"))
  ) {
    try {
      const { response, body } = await identityRequest(
        request,
        "/api/v1/auth/social",
      );
      if (response.ok && body && typeof body === "object") {
        const available = body as Partial<
          Record<(typeof socialProviders)[number]["id"], unknown>
        >;
        social = socialProviders.filter(({ id }) => available[id] === true);
      }
    } catch {
      // Password sign-in remains available when the optional provider list cannot load.
    }
  }
  let mfa = { available: false, enabled: false };
  if (user && mode === "/account") {
    try {
      const { response, body } = await identityRequest(
        request,
        "/api/v1/me/mfa",
      );
      const status = (
        body as { data?: { available?: boolean; enabled?: boolean } }
      )?.data;
      if (response.ok && status)
        mfa = {
          available: status.available === true,
          enabled: status.enabled === true,
        };
    } catch {
      // Other account controls remain available if the authenticator status cannot load.
    }
  }
  return data(
    {
      mode,
      user,
      sessions,
      enrollments,
      queue,
      csrf: csrfCookie(request),
      unavailable,
      social,
      socialResult,
      mfa,
    },
    {
      headers: { "Cache-Control": "no-store" },
      status: unavailable
        ? 503
        : mode === "/admin"
          ? user?.is_admin
            ? 200
            : user
              ? 403
              : 401
          : 200,
    },
  );
}
const errors: Record<string, string> = {
  INVALID_SOCIAL_MFA_CHALLENGE:
    "This sign-in request has expired. Start social sign-in again.",
  INVALID_SOCIAL_ENROLLMENT:
    "The code is invalid or the request has expired. Try again in this browser, or restart social sign-in.",
  SOCIAL_IDENTITY_CONFLICT:
    "Sign in with your existing FindoTrip account, then link your provider from Account.",
  SOCIAL_ENROLLMENT_MAIL_UNAVAILABLE:
    "Verification email is temporarily unavailable. Try again shortly.",
  MFA_ALREADY_ENABLED: "An authenticator is already enabled.",
  MFA_REQUIRED: "Enter your authenticator code or a recovery code to sign in.",
  INVALID_MFA_CODE:
    "That authenticator or recovery code is invalid or already used.",
  MFA_UNAVAILABLE: "Authenticator verification is temporarily unavailable.",
  REGISTRATION_PAUSED: "New account registration is temporarily paused.",
  UNAUTHENTICATED:
    "Your credentials or session are no longer valid. Please sign in again.",
  FORBIDDEN: "This action is not permitted.",
  CSRF_REJECTED: "The security check failed. Reload this page and try again.",
  RATE_LIMITED:
    "Too many attempts. Please wait 15 minutes before trying again.",
  INVALID_INPUT: "Check the form fields. Passwords must contain 12–128 bytes.",
  EMAIL_VERIFICATION_REQUIRED:
    "Verify your email before submitting an application.",
  ENROLLMENT_LOCKED:
    "This application is awaiting review or has already been approved.",
  INVALID_TRANSITION: "This application is no longer awaiting a decision.",
  AMBIGUOUS_CREDENTIALS: "Sign out before starting this action.",
  ADMIN_TRANSFER_REQUIRED:
    "An administrator must arrange an account transfer through operations.",
};
export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data(
      { error: "The security check failed.", message: null },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  let form: URLSearchParams;
  try {
    form = await readIdentityForm(request);
  } catch {
    return data(
      {
        error: "The form is too large or has an unsupported format.",
        message: null,
      },
      { status: 413, headers: { "Cache-Control": "no-store" } },
    );
  }
  const value = (key: string) => String(form.get(key) ?? "");
  const intent = value("intent");
  if (intent === "social-login" || intent === "social-link") {
    const provider = socialProviders.find(({ id }) => id === value("provider"));
    const linking = intent === "social-link";
    const feedback = (status: number, error: string) =>
      data({ error, message: null }, { status, headers: headers() });
    if (
      !provider ||
      new URL(request.url).pathname !== (linking ? "/account" : "/login")
    )
      return feedback(422, "Choose a social sign-in provider.");
    try {
      const { response } = await identityRequest(
        request,
        `/api/v1/auth/social/${provider.id}/start`,
        "POST",
        linking ? { password: value("current_password") } : {},
        false,
        linking ? value("csrf") : undefined,
        "manual",
      );
      if (response.status !== 303) {
        const message =
          response.status === 403 && linking
            ? "Check your password, then try linking again."
            : "Social sign-in could not start. Try again.";
        return feedback(response.ok ? 502 : response.status, message);
      }
      const destination = new URL(response.headers.get("Location") ?? "");
      if (
        destination.origin !== `https://${provider.host}` ||
        destination.username ||
        destination.password
      )
        return feedback(502, "Social sign-in could not start. Try again.");
      const outgoing = new Headers(headers());
      for (const cookie of response.headers.getSetCookie())
        outgoing.append("Set-Cookie", cookie);
      return redirectDocument(destination.href, {
        status: 303,
        headers: outgoing,
      });
    } catch {
      return feedback(503, "Social sign-in is unavailable. Try again shortly.");
    }
  }
  let path: string;
  let method = "POST";
  let input: unknown;
  let anonymous = false;
  switch (intent) {
    case "mfa-setup":
      path = "/me/mfa/setup";
      input = { password: value("current_password") };
      break;
    case "mfa-recovery":
    case "mfa-remove":
      path = intent === "mfa-recovery" ? "/me/mfa/recovery" : "/me/mfa/remove";
      input = {
        password: value("current_password"),
        code: value("mfa_code").trim(),
      };
      break;
    case "mfa-confirm":
      path = "/me/mfa/confirm";
      input = {
        password: value("current_password"),
        code: value("mfa_code").trim(),
      };
      break;
    case "social-mfa":
      path = "/auth/social/mfa";
      input = { token: value("token").trim() };
      break;
    case "social-enrollment-email":
      path = "/auth/social/enrollment/email";
      input = { email: value("email") };
      break;
    case "social-enrollment-verify":
      path = "/auth/social/enrollment/verify";
      input = { token: value("token").trim() };
      break;
    case "login":
      path = "/auth/login";
      input = {
        email: value("email"),
        password: value("password"),
        mfa_code: value("mfa_code").trim() || undefined,
      };
      anonymous = true;
      break;
    case "register":
      path = "/auth/register";
      input = {
        email: value("email"),
        password: value("password"),
        display_name: value("display_name"),
      };
      anonymous = true;
      break;
    case "forgot":
      path = "/auth/password/forgot";
      input = { email: value("email") };
      anonymous = true;
      break;
    case "reset":
      path = "/auth/password/reset";
      input = { token: value("token").trim(), password: value("password") };
      anonymous = true;
      break;
    case "verify":
      path = "/auth/email/verify";
      input = { token: value("token") };
      anonymous = true;
      break;
    case "resend":
      path = "/auth/email/resend";
      break;
    case "logout":
      path = "/auth/logout";
      break;
    case "profile":
      path = "/me";
      method = "PATCH";
      input = {
        display_name: value("display_name"),
        language: value("language"),
        marketing: form.has("marketing"),
      };
      break;
    case "password":
      path = "/me/password";
      input = {
        current_password: value("current_password"),
        new_password: value("new_password"),
      };
      break;
    case "deactivate":
      path = "/me/deactivate";
      input = { password: value("password") };
      break;
    case "revoke":
      path = `/me/sessions/${encodeURIComponent(value("id"))}`;
      method = "DELETE";
      break;
    case "enroll":
      path = "/me/enrollments";
      method = "PUT";
      input = {
        capability: value("capability"),
        legal_name: value("legal_name"),
        business_name: value("business_name"),
        phone: value("phone"),
        address: value("address"),
        submit: value("submit") === "yes",
      };
      break;
    case "decision":
      path = `/admin/enrollments/${encodeURIComponent(value("id"))}/decision`;
      input = { decision: value("decision"), reason: value("reason") };
      break;
    default:
      return data({ error: "Unknown action.", message: null }, { status: 400 });
  }
  try {
    const { response, body } = await identityRequest(
      request,
      `/api/v1${path}`,
      method,
      input,
      anonymous,
      value("csrf"),
    );
    const result = body as {
      error?: { code: string };
      data?: {
        message?: string;
        mfa_required?: boolean;
        secret?: string;
        recovery_codes?: string[];
      };
    };
    const headers = new Headers({ "Cache-Control": "no-store" });
    for (const c of response.headers.getSetCookie())
      headers.append("Set-Cookie", c);
    if (
      intent === "login" &&
      ["MFA_REQUIRED", "INVALID_MFA_CODE"].includes(result.error?.code ?? "")
    ) {
      return data(
        {
          error: errors[result.error?.code ?? ""],
          message: null,
          mfaEmail: value("email"),
        },
        { status: response.status, headers },
      );
    }
    if (!response.ok)
      return data(
        {
          error:
            intent === "reset" && response.status === 401
              ? "This reset token is invalid or expired. Request new reset instructions and try again."
              : (errors[result.error?.code ?? ""] ??
                "The service could not complete this request. Try again."),
          message: null,
        },
        { status: response.status, headers },
      );
    if (
      intent === "mfa-setup" ||
      intent === "mfa-confirm" ||
      intent === "mfa-recovery"
    ) {
      return data(
        {
          error: null,
          message:
            intent === "mfa-confirm"
              ? "Authenticator enabled. Other sessions were signed out."
              : intent === "mfa-recovery"
                ? "Recovery codes replaced."
                : null,
          setupSecret: result.data?.secret,
          recoveryCodes: result.data?.recovery_codes,
        },
        { headers },
      );
    }
    if (intent === "login") return redirect("/account", { headers });
    if (intent === "social-enrollment-verify" || intent === "social-mfa")
      return redirect(
        result.data?.mfa_required ? "/login?social=mfa" : "/workspace",
        { status: 303, headers },
      );
    if (["logout", "password", "deactivate"].includes(intent))
      return redirect("/login", { headers });
    return data(
      {
        error: null,
        message: result.data?.message ?? "Changes saved.",
        resetComplete: intent === "reset",
      },
      { headers },
    );
  } catch {
    return data(
      {
        error: "The account service is unavailable. Please try again.",
        message: null,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
function Field({
  name,
  label,
  type = "text",
  defaultValue,
  required = true,
  maxLength = 128,
}: {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="field">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        maxLength={maxLength}
        minLength={type === "password" ? 12 : undefined}
        autoCapitalize={name === "token" ? "none" : undefined}
        spellCheck={name === "token" ? false : undefined}
        autoComplete={
          type === "password"
            ? name === "current_password"
              ? "current-password"
              : "new-password"
            : name === "email"
              ? "email"
              : undefined
        }
      />
    </label>
  );
}
function AuthForm({
  intent,
  csrf,
  children,
}: {
  intent: string;
  csrf: string;
  children: React.ReactNode;
}) {
  return (
    <Form method="post" className="account-form">
      <input type="hidden" name="intent" value={intent} />
      <input type="hidden" name="csrf" value={csrf} />
      {children}
    </Form>
  );
}
export default function Account() {
  const {
    mode,
    user,
    sessions,
    enrollments,
    queue,
    csrf,
    unavailable,
    social,
    socialResult,
    mfa,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const feedback = useFeedbackFocus<HTMLDivElement>(result);
  const resetComplete =
    mode === "/reset" &&
    result &&
    "resetComplete" in result &&
    result.resetComplete;
  const mfaEmail =
    result && "mfaEmail" in result && typeof result.mfaEmail === "string"
      ? result.mfaEmail
      : undefined;
  const setupSecret =
    result && "setupSecret" in result && typeof result.setupSecret === "string"
      ? result.setupSecret
      : null;
  const recoveryCodes =
    result && "recoveryCodes" in result && Array.isArray(result.recoveryCodes)
      ? result.recoveryCodes.filter(
          (code): code is string => typeof code === "string",
        )
      : [];
  const busy = useNavigation().state !== "idle";
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b bg-white">
        <nav
          className="mx-auto flex max-w-6xl flex-wrap items-center gap-5 px-6 py-5"
          aria-label="Main"
        >
          <Link to="/" className="mr-auto font-semibold text-forest">
            FindoTrip
          </Link>
          {user ? (
            <>
              <Link to="/account">Account</Link>
              <Link to="/manage">My listings</Link>
              <Link to="/providers">Become a provider</Link>
              {user.is_admin && <Link to="/admin">Review providers</Link>}
              <AuthForm intent="logout" csrf={csrf}>
                <button disabled={busy}>Sign out</button>
              </AuthForm>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Create account</Link>
              <Link to="/reset">Reset password</Link>
            </>
          )}
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-6 py-12">
        <p className="eyebrow">Your FindoTrip</p>
        <h1 className="mt-4 text-4xl font-semibold">
          {mode === "/providers"
            ? "Become a travel provider"
            : mode === "/admin"
              ? "Provider applications"
              : user
                ? `Welcome, ${user.display_name}`
                : mode === "/register"
                  ? "Create your account"
                  : mode === "/reset"
                    ? "Recover your account"
                    : "Sign in to FindoTrip"}
        </h1>
        <div className="my-6">
          {unavailable && (
            <p role="alert" className="notice">
              The account service is unavailable. Try again shortly.
            </p>
          )}
          {!user && mode === "/login" && socialResult === "email-required" && (
            <p className="notice" role="status">
              Your provider did not supply a verified email. Sign in with your
              email and password or{" "}
              <Link className="underline" to="/register">
                create a FindoTrip account
              </Link>
              . Then open Account to link your provider.
            </p>
          )}
          {!user && mode === "/login" && socialResult === "link-required" && (
            <p className="notice" role="status">
              Sign in with your FindoTrip email and password, then open Account
              to link your provider.
            </p>
          )}
          {user && mode === "/account" && socialResult === "link-conflict" && (
            <p className="notice" role="status">
              This provider could not be linked. Try a different provider.
            </p>
          )}
          {((mode === "/login" && !user) || (mode === "/account" && user)) &&
            (socialResult === "cancelled" || socialResult === "failed") && (
              <p className="notice" role="status">
                {socialResult === "cancelled"
                  ? user
                    ? "Account linking was cancelled."
                    : "Social sign-in was cancelled."
                  : user
                    ? "The provider could not finish account linking. Try again."
                    : "The provider could not finish sign-in. Try again or use your password."}
              </p>
            )}
          {result?.error && (
            <div ref={feedback} tabIndex={-1} role="alert" className="notice">
              {result.error}
            </div>
          )}
          {result?.message && (
            <div
              ref={feedback}
              tabIndex={-1}
              role="status"
              className="notice success"
            >
              {result.message}
              {resetComplete && (
                <Link className="ml-2 underline" to="/login">
                  Sign in
                </Link>
              )}
            </div>
          )}
          {busy && <p role="status">Saving…</p>}
        </div>
        <fieldset
          disabled={busy || unavailable}
          className="grid gap-6 border-0 p-0 md:grid-cols-2"
        >
          {!user && mode === "/login" && socialResult === "verify-email" && (
            <section className="account-card">
              <h2>Verify your email to finish signing up</h2>
              <p>Request a code and enter it in this browser.</p>
              <AuthForm intent="social-enrollment-email" csrf={csrf}>
                <Field
                  name="email"
                  label="Email"
                  type="email"
                  maxLength={254}
                />
                <button>Send verification code</button>
              </AuthForm>
              <AuthForm intent="social-enrollment-verify" csrf={csrf}>
                <Field name="token" label="Verification code" maxLength={64} />
                <button>Verify email and sign in</button>
              </AuthForm>
            </section>
          )}
          {!user && mode === "/login" && socialResult === "mfa" && (
            <section className="account-card">
              <h2>Verify your sign-in</h2>
              <AuthForm intent="social-mfa" csrf={csrf}>
                <label className="field">
                  Authenticator or recovery code
                  <input
                    name="token"
                    autoComplete="one-time-code"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={64}
                  />
                </label>
                <button>Verify and sign in</button>
              </AuthForm>
            </section>
          )}
          {user && mode === "/account" && (mfa.available || mfa.enabled) && (
            <section className="account-card" aria-labelledby="authenticator">
              <h2 id="authenticator">Authenticator app</h2>
              {mfa.enabled ? (
                <>
                  <p>Authenticator verification is enabled.</p>
                  {mfa.available && (
                    <Form method="post" className="account-form">
                      <input type="hidden" name="csrf" value={csrf} />
                      <Field
                        name="current_password"
                        label="Current password"
                        type="password"
                        maxLength={128}
                      />
                      <label className="field">
                        Authenticator or recovery code
                        <input
                          name="mfa_code"
                          autoComplete="one-time-code"
                          autoCapitalize="none"
                          spellCheck={false}
                          maxLength={64}
                          required
                        />
                      </label>
                      <button name="intent" value="mfa-recovery">
                        Replace recovery codes
                      </button>
                      <button name="intent" value="mfa-remove">
                        Remove authenticator
                      </button>
                    </Form>
                  )}
                </>
              ) : (
                <>
                  <AuthForm intent="mfa-setup" csrf={csrf}>
                    <Field
                      name="current_password"
                      label="Current password"
                      type="password"
                      maxLength={128}
                    />
                    <button>Generate setup key</button>
                  </AuthForm>
                  {setupSecret && (
                    <p>
                      Add this setup key to your authenticator app as a
                      time-based entry for FindoTrip.
                      <code className="mt-2 block break-all">
                        {setupSecret}
                      </code>
                    </p>
                  )}
                  <AuthForm intent="mfa-confirm" csrf={csrf}>
                    <Field
                      name="current_password"
                      label="Current password"
                      type="password"
                      maxLength={128}
                    />
                    <label className="field">
                      Authenticator code
                      <input
                        name="mfa_code"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                      />
                    </label>
                    <button>Enable authenticator</button>
                  </AuthForm>
                </>
              )}
              {recoveryCodes.length > 0 && (
                <>
                  <h3>Recovery codes</h3>
                  <p>
                    Save these codes somewhere private. Each code works once and
                    is shown here only when issued.
                  </p>
                  <ul className="list-disc pl-5">
                    {recoveryCodes.map((code) => (
                      <li key={code}>
                        <code className="break-all">{code}</code>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
          {social.length > 0 && (
            <section className="account-card">
              <h2>{user ? "Link a sign-in provider" : "Social sign-in"}</h2>
              <AuthForm
                intent={user ? "social-link" : "social-login"}
                csrf={csrf}
              >
                {user && (
                  <Field
                    name="current_password"
                    label="Current password"
                    type="password"
                  />
                )}
                {social.map(({ id, label }) => (
                  <button key={id} name="provider" value={id}>
                    {user ? `Link ${label}` : `Continue with ${label}`}
                  </button>
                ))}
              </AuthForm>
            </section>
          )}
          {!user && (
            <>
              {mode === "/register" ? (
                <section className="account-card">
                  <h2>Travel starts here</h2>
                  <AuthForm intent="register" csrf={csrf}>
                    <Field
                      name="display_name"
                      label="Your name"
                      maxLength={100}
                    />
                    <Field
                      name="email"
                      label="Email"
                      type="email"
                      maxLength={254}
                    />
                    <Field
                      name="password"
                      label="Password (12–128 bytes)"
                      type="password"
                    />
                    <button>Create account</button>
                  </AuthForm>
                  <p className="mt-4">
                    Then check your email to verify and sign in.
                  </p>
                </section>
              ) : mode === "/reset" ? (
                !resetComplete && (
                  <>
                    <section className="account-card">
                      <h2>Request reset instructions</h2>
                      <AuthForm intent="forgot" csrf={csrf}>
                        <Field
                          name="email"
                          label="Email"
                          type="email"
                          maxLength={254}
                        />
                        <button>Send instructions</button>
                      </AuthForm>
                    </section>
                    <section className="account-card">
                      <h2>Set a new password</h2>
                      <AuthForm intent="reset" csrf={csrf}>
                        <Field name="token" label="Token from your email" />
                        <Field
                          name="password"
                          label="New password (12–128 bytes)"
                          type="password"
                        />
                        <button>Reset password</button>
                      </AuthForm>
                    </section>
                  </>
                )
              ) : (
                <section className="account-card">
                  <h2>Welcome back</h2>
                  <AuthForm
                    key={mfaEmail ? "mfa" : "password"}
                    intent="login"
                    csrf={csrf}
                  >
                    <Field
                      name="email"
                      label="Email"
                      type="email"
                      defaultValue={mfaEmail}
                      maxLength={254}
                    />
                    <label className="field">
                      Password
                      <input
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        required
                        maxLength={128}
                      />
                    </label>
                    {mfaEmail && (
                      <label className="field">
                        Authenticator or recovery code
                        <input
                          name="mfa_code"
                          autoComplete="one-time-code"
                          autoCapitalize="none"
                          spellCheck={false}
                          required
                          maxLength={64}
                        />
                      </label>
                    )}
                    <button>Sign in</button>
                  </AuthForm>
                  <Link to="/reset" className="mt-4 inline-block underline">
                    Forgot password?
                  </Link>
                  <Link
                    to="/account-appeal"
                    className="mt-4 inline-block underline"
                  >
                    Appeal a suspension or ban
                  </Link>
                  {["/providers", "/admin"].includes(mode) && (
                    <p className="mt-4">
                      Sign in to continue. Access depends on your account
                      permissions.
                    </p>
                  )}
                </section>
              )}
            </>
          )}
          {mode !== "/providers" && mode !== "/admin" && mode !== "/reset" && (
            <section className="account-card">
              <h2>Verify your email</h2>
              <p>Use the single-use token from your verification email.</p>
              <AuthForm intent="verify" csrf={csrf}>
                <Field name="token" label="Verification token" maxLength={64} />
                <button>Verify email</button>
              </AuthForm>
            </section>
          )}
          {user && mode !== "/providers" && mode !== "/admin" && (
            <>
              <section className="account-card">
                <h2>Profile and preferences</h2>
                <p>
                  {user.email} ·{" "}
                  {user.email_verified ? "Verified" : "Verification required"}
                </p>
                <p>
                  Customer{user.is_admin ? " · Administrator" : ""}
                  {user.capabilities
                    .map((c) => ` · ${c.replaceAll("_", " ")}`)
                    .join("")}
                </p>
                <Link className="underline" to="/workspace">
                  Favorites, reviews, and privacy settings
                </Link>
                <Link className="underline" to="/announcements">
                  Announcements and preferences
                </Link>
                <AuthForm intent="profile" csrf={csrf}>
                  <Field
                    name="display_name"
                    label="Display name"
                    defaultValue={user.display_name}
                    maxLength={100}
                  />
                  <label className="field">
                    Language
                    <select
                      name="language"
                      defaultValue={user.preferences.language}
                    >
                      <option value="en">English</option>
                      <option value="ur">Urdu</option>
                    </select>
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="marketing"
                      defaultChecked={user.preferences.marketing}
                    />{" "}
                    Email marketing preference
                  </label>
                  <button>Save profile</button>
                </AuthForm>
                {!user.email_verified && (
                  <AuthForm intent="resend" csrf={csrf}>
                    <button>Resend verification</button>
                  </AuthForm>
                )}
              </section>
              <section className="account-card">
                <h2>Signed-in devices</h2>
                {sessions.map((s) => (
                  <div key={s.id} className="mt-4 border-t pt-3">
                    <p>
                      {s.device_name} · {s.kind}
                      {s.current ? " · This session" : ""}
                    </p>
                    <AuthForm intent="revoke" csrf={csrf}>
                      <input type="hidden" name="id" value={s.id} />
                      <button>Revoke session</button>
                    </AuthForm>
                  </div>
                ))}
              </section>
              <section className="account-card">
                <h2 id="change-password">Change password</h2>
                <p>Changing your password signs out every device.</p>
                <AuthForm intent="password" csrf={csrf}>
                  <Field
                    name="current_password"
                    label="Current password"
                    type="password"
                  />
                  <Field
                    name="new_password"
                    label="New password"
                    type="password"
                  />
                  <button>Change password</button>
                </AuthForm>
              </section>
              <section className="account-card">
                <h2>Deactivate account</h2>
                <p>
                  This signs out all devices and disables account access.
                  Records are retained for operational review. To request
                  deletion, open{" "}
                  <Link className="underline" to="/workspace#privacy">
                    Privacy in your workspace
                  </Link>
                  .
                </p>
                <AuthForm intent="deactivate" csrf={csrf}>
                  <Field
                    name="password"
                    label="Confirm password"
                    type="password"
                  />
                  <button>Deactivate my account</button>
                </AuthForm>
              </section>
            </>
          )}
          {user && mode === "/providers" && (
            <>
              {["property_owner", "vehicle_owner", "tour_guide"].map(
                (capability) => {
                  const e = enrollments.find(
                    (e) => e.capability === capability,
                  );
                  const editable =
                    !e ||
                    ["draft", "changes_requested", "rejected"].includes(
                      e.status,
                    );
                  return (
                    <section className="account-card" key={capability}>
                      <h2>{capability.replaceAll("_", " ")}</h2>
                      <p>
                        {e?.status.replaceAll("_", " ") ??
                          "Start an application"}
                      </p>
                      {e && (
                        <Link
                          className="underline"
                          to={`/tickets?enrollment=${e.id}`}
                        >
                          Ask about this enrollment
                        </Link>
                      )}
                      {e?.history.map((h, i) => (
                        <p key={i} className="mt-2 text-sm">
                          {h.action.replaceAll("_", " ")}
                          {h.reason ? `: ${h.reason}` : ""}
                        </p>
                      ))}
                      {editable && (
                        <AuthForm intent="enroll" csrf={csrf}>
                          <input
                            type="hidden"
                            name="capability"
                            value={capability}
                          />
                          <Field
                            name="legal_name"
                            label="Legal name"
                            defaultValue={e?.legal_name}
                            required={false}
                            maxLength={120}
                          />
                          <Field
                            name="business_name"
                            label="Business / trading name"
                            defaultValue={e?.business_name}
                            required={false}
                            maxLength={160}
                          />
                          <Field
                            name="phone"
                            label="Phone"
                            defaultValue={e?.phone}
                            required={false}
                            maxLength={30}
                          />
                          <Field
                            name="address"
                            label="Business address"
                            defaultValue={e?.address}
                            required={false}
                            maxLength={500}
                          />
                          <button name="submit" value="no">
                            Save draft
                          </button>
                          <button name="submit" value="yes">
                            Submit for review
                          </button>
                          <p>
                            Submission requires all fields and a verified email.
                          </p>
                        </AuthForm>
                      )}
                    </section>
                  );
                },
              )}
            </>
          )}
          {user &&
            mode === "/admin" &&
            (user.is_admin ? (
              <>
                {queue.length === 0 && <p>No provider applications yet.</p>}
                <AdminNavigation />
                {queue.map((e) => (
                  <section className="account-card" key={e.id}>
                    <h2>{e.business_name || "Draft application"}</h2>
                    <p>
                      {e.capability.replaceAll("_", " ")} ·{" "}
                      {e.status.replaceAll("_", " ")}
                    </p>
                    <p>
                      {e.legal_name} · {e.phone}
                    </p>
                    <p>{e.address}</p>
                    {e.history.map((h, i) => (
                      <p key={i}>
                        {h.action}: {h.reason}
                      </p>
                    ))}
                    {e.status === "submitted" && e.user_id !== user.id && (
                      <AuthForm intent="decision" csrf={csrf}>
                        <input type="hidden" name="id" value={e.id} />
                        <label className="field">
                          Decision
                          <select name="decision">
                            <option value="approved">Approve</option>
                            <option value="changes_requested">
                              Request changes
                            </option>
                            <option value="rejected">Reject</option>
                          </select>
                        </label>
                        <Field
                          name="reason"
                          label="Reason for this decision"
                          maxLength={1000}
                        />
                        <button>Record decision</button>
                      </AuthForm>
                    )}
                  </section>
                ))}
              </>
            ) : (
              <p role="alert">
                Administrator permission is required to review applications.
              </p>
            ))}
        </fieldset>
      </main>
    </div>
  );
}
