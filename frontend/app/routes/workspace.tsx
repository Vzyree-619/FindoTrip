import { TravelerReviews } from "../components/traveler-reviews";
import { workspacePages, type WorkspacePages } from "../lib/workspace-pages";
import { TripPlan } from "../components/trip-plan";
import { useFeedbackFocus } from "../lib/feedback-focus";
import { serverClient } from "../lib/client.server";
import { ApiResponseError } from "../lib/api-client";
import {
  Form,
  Link,
  data,
  useActionData,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import type { components } from "../api/schema";
import { csrfCookie } from "../lib/identity.server";
import { action, message } from "../lib/workspace.server";
import { Fields } from "../components/review";
import styles from "../styles/reviews.css?url";

export { action };
export const links = () => [{ rel: "stylesheet", href: styles }];

type S = components["schemas"];
export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [{ title: "Travel workspace · FindoTrip" }];

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const state = {
    pages: {} as WorkspacePages,
    exportFailed: url.searchParams.has("export_failed"),
    csrf: csrfCookie(request),
    me: null as S["UserDto"] | null,
    workspace: null as S["Workspace"] | null,
    error: null as string | null,
    signIn: false,
  };
  try {
    const pages = workspacePages(url.search);
    const client = serverClient(request);
    const [me, workspace] = await Promise.all([
      client.me(),
      client.workspace(true, { size: 6, ...pages }),
    ]);
    return data({ ...state, pages, me: me.data, workspace: workspace.data });
  } catch (e) {
    const status =
      e instanceof ApiResponseError && e.status >= 400
        ? e.status
        : e instanceof RangeError
          ? 422
          : 503;
    return data(
      {
        ...state,
        error:
          status === 422
            ? "This page link is invalid. Open your latest trips and reviews."
            : message(status),
        signIn: status === 401,
      },
      { status },
    );
  }
}

export default function WorkspacePage() {
  const { csrf, me, workspace, error, signIn, exportFailed, pages } =
    useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const actionError = result && "error" in result ? result.error : null;
  const feedback = useFeedbackFocus<HTMLParagraphElement>(actionError);
  const succeeded = result && "success" in result && result.success;
  return (
    <main id="main" tabIndex={-1} className="traveler-workspace space-y-6">
      <div className="page-heading">
        <h1>Your travel workspace</h1>
        {workspace && (
          <div className="wrap-actions">
            <Link to="/weather" className="text-link">
              Weather
            </Link>
            <Link to="/currency" className="text-link">
              Currency
            </Link>
            <Link to="/date-search" className="action">
              Search by date
            </Link>
          </div>
        )}
      </div>
      {(error || actionError) && (
        <p ref={feedback} tabIndex={-1} role="alert" className="notice">
          {error ?? actionError}{" "}
          {error && !signIn && (
            <Link className="underline" to="/workspace">
              Open workspace
            </Link>
          )}
        </p>
      )}
      {succeeded && (
        <p role="status" className="notice">
          Saved.
        </p>
      )}
      {signIn && (
        <Link className="underline" to="/login">
          Sign in
        </Link>
      )}
      {me && workspace && (
        <>
          <TripPlan workspace={workspace} csrf={csrf} pages={pages} />
          <TravelerReviews workspace={workspace} csrf={csrf} pages={pages} />
          <div className="preference-grid">
            <section className="account-card" id="preferences" tabIndex={-1}>
              <h2 className="text-xl font-semibold">Preferences</h2>
              <Form method="post" className="account-form">
                <Fields intent="settings" csrf={csrf} />
                <label>
                  <input
                    type="checkbox"
                    name="review_reminders"
                    defaultChecked={me.preferences.review_reminders}
                  />{" "}
                  Show review invitations and reminders
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="chat_notifications"
                    defaultChecked={me.preferences.chat_notifications}
                  />{" "}
                  Chat notifications
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="private_profile"
                    defaultChecked={me.preferences.private_profile}
                  />{" "}
                  Use “Verified guest” on public reviews
                </label>
                <label className="field">
                  Appearance
                  <select
                    name="appearance"
                    defaultValue={me.preferences.appearance}
                  >
                    <option value="system">System</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                  </select>
                </label>
                <button>Save preferences</button>
              </Form>
            </section>
            <section
              className="account-card space-y-3"
              id="privacy"
              tabIndex={-1}
            >
              <h2 className="text-xl font-semibold">Privacy</h2>
              {exportFailed && (
                <p role="alert">
                  The export failed. Check your password and try again.
                </p>
              )}
              <Form
                method="post"
                className="account-form"
                action="/workspace/export"
                reloadDocument
              >
                <Fields intent="export" csrf={csrf} />
                <label className="field">
                  Current password
                  <input
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    required
                  />
                </label>
                <button>Download my data</button>
              </Form>
              {workspace.deletion_requested ? (
                <p>Deletion request pending retention review.</p>
              ) : (
                <Form method="post" className="account-form">
                  <Fields intent="deletion" csrf={csrf} />
                  <label className="field">
                    Confirm password for deletion request
                    <input
                      type="password"
                      name="password"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <button className="danger">Request account deletion</button>
                </Form>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
