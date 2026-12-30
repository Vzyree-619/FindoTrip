import { availabilityAfterLogin } from "./travel-search";
import {
  data,
  redirect,
  redirectDocument,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { ApiResponseError } from "./api-client";
import { serverClient } from "./client.server";
import {
  identityRequest,
  publicOrigin,
  csrfCookie,
  readIdentityForm,
} from "./identity.server";
type User = components["schemas"]["UserDto"];
type Enrollment = components["schemas"]["EnrollmentDto"];
type Session = components["schemas"]["SessionDto"];
const socialProviders = [
  { id: "google", label: "Google", host: "accounts.google.com" },
  { id: "facebook", label: "Facebook", host: "www.facebook.com" },
] as const;

const headers = () => ({ "Cache-Control": "no-store" });
export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const mode = url.pathname.toLowerCase().replace(/\/+$/, "");
  const socialResult = url.searchParams.get("social");
  const resumeTrip = ["/login", "/register"].includes(mode)
    ? availabilityAfterLogin(url.searchParams)
    : null;
  const client = serverClient(request);
  let user: User | null = null;
  let sessions: Session[] = [];
  let enrollments: Enrollment[] = [];
  let unavailable = false;
  try {
    user = (await client.me()).data;
    if (user && resumeTrip) return redirect(resumeTrip, { headers: headers() });
    if (user && mode === "/reset")
      return redirect("/account#change-password", { headers: headers() });
    if (user && (mode === "/login" || mode === "/register"))
      return redirect("/account", { headers: headers() });
    if (user && mode === "/providers")
      enrollments = (await client.enrollments()).data;
    else if (user) sessions = (await client.sessions()).data;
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
      resumeTrip,
      user,
      sessions,
      enrollments,
      csrf: csrfCookie(request),
      unavailable,
      social,
      socialResult,
      mfa,
    },
    {
      headers: { "Cache-Control": "no-store" },
      status: unavailable ? 503 : 200,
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
      input = { token: value("token").trim() };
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
          verificationFailed: intent === "verify",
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
    if (intent === "login") {
      const url = new URL(request.url);
      const resumeTrip =
        url.pathname.toLowerCase().replace(/\/+$/, "") === "/login"
          ? availabilityAfterLogin(url.searchParams)
          : null;
      return redirect(resumeTrip ?? "/account", { headers });
    }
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
        verified: intent === "verify",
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
