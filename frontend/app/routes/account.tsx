import {
  Form,
  Link,
  useLoaderData,
  useActionData,
  useNavigation,
  type MetaFunction,
} from "react-router";
import {
  AuthForm,
  Field,
  PasswordEntry,
  VerifyEmail,
  loginSelection,
} from "../components/account-forms";
import { action, loader } from "../lib/account.server";
import { useFeedbackFocus } from "../lib/feedback-focus";
import styles from "../styles/account.css?url";

export { action, loader };
export const headers = () => ({ "Cache-Control": "no-store" });
export const links = () => [{ rel: "stylesheet", href: styles }];
const pages: Record<string, string> = {
  "/login": "Sign in",
  "/register": "Create an account",
  "/reset": "Recover your account",
  "/providers": "Provider enrollment",
};
export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: (pages[data?.mode ?? ""] ?? "Your account") + " · FindoTrip" },
];

export default function Account() {
  const {
    mode,
    resumeTrip,
    user,
    sessions,
    enrollments,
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
    <div className="route-body">
      <main
        id="main"
        tabIndex={-1}
        className={user ? "account-shell" : "entry-page"}
      >
        <div className={user ? "account-body" : "entry-form"}>
          <div className="page-heading">
            <h1>
              {mode === "/providers"
                ? "Become a travel provider"
                : user
                  ? `Welcome, ${user.display_name}`
                  : mode === "/register"
                    ? "Create your account"
                    : mode === "/reset"
                      ? "Recover your account"
                      : "Sign in to FindoTrip"}
            </h1>
            {user && (
              <div className="wrap-actions">
                {mode === "/account" && user.is_admin && (
                  <Link to="/admin/overview" className="action">
                    Admin overview
                  </Link>
                )}
                {mode === "/account" && (
                  <Link
                    to={user.capabilities.length ? "/manage" : "/providers"}
                    className="action secondary"
                  >
                    {user.capabilities.length
                      ? "My listings"
                      : "Become a provider"}
                  </Link>
                )}
                <AuthForm intent="logout" csrf={csrf}>
                  <button disabled={busy}>Sign out</button>
                </AuthForm>
              </div>
            )}
          </div>
          <div className="entry-feedback">
            {unavailable && (
              <p role="alert" className="notice">
                The account service is unavailable. Try again shortly.
              </p>
            )}
            {!user &&
              mode === "/login" &&
              socialResult === "email-required" && (
                <p className="notice" role="status">
                  Your provider did not supply a verified email. Sign in with
                  your email and password or{" "}
                  <Link className="underline" to="/register">
                    create a FindoTrip account
                  </Link>
                  . Then open Account to link your provider.
                </p>
              )}
            {!user && mode === "/login" && socialResult === "link-required" && (
              <p className="notice" role="status">
                Sign in with your FindoTrip email and password, then open
                Account to link your provider.
              </p>
            )}
            {user &&
              mode === "/account" &&
              socialResult === "link-conflict" && (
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
                {(resetComplete ||
                  (!user && "verified" in result && result.verified)) && (
                  <Link
                    className="ml-2 underline"
                    to={"/login" + loginSelection(resumeTrip)}
                  >
                    Sign in
                  </Link>
                )}
              </div>
            )}
            {busy && <p role="status">Saving…</p>}
          </div>
          <fieldset disabled={busy || unavailable} className="account-panels">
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
                  <Field
                    name="token"
                    label="Verification code"
                    maxLength={64}
                  />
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
                      Save these codes somewhere private. Each code works once
                      and is shown here only when issued.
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
              <section className="account-card social-providers">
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
              <PasswordEntry
                mode={mode}
                csrf={csrf}
                mfaEmail={mfaEmail}
                resumeTrip={resumeTrip}
                resetComplete={!!resetComplete}
              />
            )}
            {!user?.email_verified &&
              mode !== "/providers" &&
              mode !== "/reset" &&
              !(result && "verified" in result && result.verified) && (
                <VerifyEmail
                  csrf={csrf}
                  open={
                    mode !== "/login" ||
                    !!(
                      result &&
                      "verificationFailed" in result &&
                      result.verificationFailed
                    )
                  }
                />
              )}
            {!user && mode === "/login" && (
              <Link to="/account-appeal" className="appeal-link underline">
                Appeal a suspension or ban
              </Link>
            )}
            {user && mode !== "/providers" && (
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
                      Opt in to marketing emails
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
                      autoComplete="current-password"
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
                              Submission requires all fields and a verified
                              email.
                            </p>
                          </AuthForm>
                        )}
                      </section>
                    );
                  },
                )}
              </>
            )}
          </fieldset>
        </div>
        {!user && <div className="entry-landscape" aria-hidden="true" />}
      </main>
    </div>
  );
}
