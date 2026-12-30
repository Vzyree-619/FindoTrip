import { Form, Link } from "react-router";

export function Field({
  name,
  label,
  type = "text",
  defaultValue,
  required = true,
  maxLength = 128,
  autoComplete,
}: {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
  maxLength?: number;
  autoComplete?: string;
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
        minLength={
          type === "password" &&
          name !== "current_password" &&
          autoComplete !== "current-password"
            ? 12
            : undefined
        }
        autoCapitalize={name === "token" ? "none" : undefined}
        spellCheck={name === "token" ? false : undefined}
        autoComplete={
          autoComplete ??
          (type === "password"
            ? name === "current_password"
              ? "current-password"
              : "new-password"
            : name === "email"
              ? "email"
              : name === "token"
                ? "one-time-code"
                : name === "display_name"
                  ? "name"
                  : undefined)
        }
      />
    </label>
  );
}
export function AuthForm({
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

export function PasswordEntry({
  mode,
  csrf,
  mfaEmail,
  resumeTrip,
  resetComplete,
}: {
  mode: string;
  csrf: string;
  mfaEmail?: string;
  resumeTrip: string | null;
  resetComplete: boolean;
}) {
  const selection = loginSelection(resumeTrip);
  return (
    <>
      {mode === "/register" ? (
        <section className="account-card">
          <p>Save places, request bookings and manage your trips.</p>
          <AuthForm intent="register" csrf={csrf}>
            <Field name="display_name" label="Your name" maxLength={100} />
            <Field name="email" label="Email" type="email" maxLength={254} />
            <Field
              name="password"
              label="Password (12–128 bytes)"
              type="password"
            />
            <button>Create account</button>
          </AuthForm>
          <p className="mt-4">Check your email for a verification token.</p>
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
          {resumeTrip && (
            <p>
              Sign in with your password to return to your selected dates and
              request a quote.
            </p>
          )}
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
          <div className="entry-links">
            <Link to={"/register" + selection} className="underline">
              Create a new account
            </Link>
            <Link to="/reset" className="underline">
              Forgot password?
            </Link>
          </div>
          {mode === "/providers" && (
            <p className="mt-4">
              Sign in to continue. Access depends on your account permissions.
            </p>
          )}
        </section>
      )}

      {(mode === "/register" || (mode === "/reset" && !resetComplete)) && (
        <Link className="text-link" to={"/login" + selection}>
          Already have an account? Sign in
        </Link>
      )}
    </>
  );
}

// Keep only the fields that the server already validated when switching
// between registration and password sign-in.
export function loginSelection(resumeTrip: string | null) {
  if (!resumeTrip) return "";
  const [path, search] = resumeTrip.split("?");
  const query = new URLSearchParams(search);
  query.set("listing", path.slice("/availability/".length));
  return "?" + query;
}

export function VerifyEmail({ csrf, open }: { csrf: string; open: boolean }) {
  return (
    <details className="account-card verify-email" open={open}>
      <summary>Verify your email</summary>
      <p>Use the single-use token from your verification email.</p>
      <AuthForm intent="verify" csrf={csrf}>
        <Field name="token" label="Verification token" maxLength={64} />
        <button>Verify email</button>
      </AuthForm>
    </details>
  );
}
