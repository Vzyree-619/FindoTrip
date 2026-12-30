import {
  Form,
  Link,
  data,
  useActionData,
  useNavigation,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import {
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

export const meta = () => [{ title: "Account appeal · FindoTrip" }];
export const headers = () => ({ "Cache-Control": "private, no-store" });

const states: Record<string, string> = {
  none: "There is no appeal on file.",
  pending: "Your appeal is awaiting review.",
  approved: "Your appeal was approved. Sign in to access your account.",
  declined: "Your appeal was declined.",
  closed: "Your appeal closed when the restriction ended.",
};

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const form = await readIdentityForm(request);
    const intent = form.get("intent");
    if (intent !== "submit" && intent !== "check")
      return data(
        { error: "Choose whether to submit or check an appeal." },
        { status: 422 },
      );
    const result = await identityRequest(
      request,
      "/api/v1/account-appeal",
      "POST",
      {
        email: form.get("email"),
        password: form.get("password"),
        ...(intent === "submit"
          ? { statement: form.get("statement") ?? "" }
          : {}),
      },
      true,
    );
    if (!result.response.ok) {
      const code = result.response.status;
      const error =
        code === 401
          ? "The email or password was incorrect."
          : code === 409
            ? "This account has no restriction eligible for appeal."
            : code === 429
              ? "Too many attempts. Try again later."
              : code === 422
                ? "Check your email and enter an appeal of 3–1,200 characters."
                : "Appeals are temporarily unavailable.";
      return data({ error }, { status: code });
    }
    return data({
      appeal: (result.body as components["schemas"]["AppealStatusResponse"])
        .data,
    });
  } catch {
    return data(
      { error: "Appeals are temporarily unavailable." },
      { status: 503 },
    );
  }
}

export default function AccountAppeal() {
  const result = useActionData<typeof action>();
  const busy = useNavigation().state !== "idle";
  return (
    <main id="main" tabIndex={-1} className="account-shell">
      <Link className="underline" to="/login">
        Back to sign in
      </Link>
      <h1 className="text-3xl font-semibold">Account appeal</h1>
      <section className="account-card space-y-3">
        <p>
          Use your account email and password to submit one appeal per
          restriction or check its status.
        </p>
        {result && "error" in result && <p role="alert">{result.error}</p>}
        {result && "appeal" in result && (
          <div role="status">
            <p>{states[result.appeal.state]}</p>
            {result.appeal.review_reason && (
              <p className="whitespace-pre-wrap">
                {result.appeal.review_reason}
              </p>
            )}
          </div>
        )}
        <Form method="post" className="account-form">
          <label className="field">
            Email
            <input
              type="email"
              name="email"
              autoComplete="username"
              maxLength={254}
              required
            />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              maxLength={128}
              required
            />
          </label>
          <label className="field">
            Appeal statement
            <textarea name="statement" maxLength={1200} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button name="intent" value="check" disabled={busy}>
              Check status
            </button>
            <button name="intent" value="submit" disabled={busy}>
              Submit appeal
            </button>
          </div>
        </Form>
      </section>
    </main>
  );
}
