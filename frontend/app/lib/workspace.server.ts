import { data, redirect, type ActionFunctionArgs } from "react-router";
import {
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "./identity.server";

export function message(status: number) {
  return (
    (
      {
        401: "Sign in or check your password.",
        403: "Your account cannot perform this action.",
        404: "This listing, review, or booking is unavailable.",
        409: "This request conflicts with the current record. Reload and check the status.",
        422: "Check your entries and photo selection.",
        429: "Too many attempts. Try again later.",
      } as Record<number, string>
    )[status] ?? "The workspace is temporarily unavailable."
  );
}

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin())
    return data({ error: "Security check failed." }, { status: 403 });
  try {
    const f = await readIdentityForm(request);
    const intent = f.get("intent");
    const path = new URL(request.url).pathname
      .toLowerCase()
      .replace(/\/+$/, "");
    const allowed =
      path === "/workspace"
        ? ["settings", "deletion", "remove", "create", "edit", "withdraw"]
        : path === "/admin/reviews"
          ? ["hide", "restore", "dismiss_reports"]
          : path === "/manage/reviews"
            ? ["reply"]
            : ["save", "report"];
    if (!intent || !allowed.includes(intent))
      return data(
        { error: "This action is unavailable on the current page." },
        { status: 422 },
      );
    let endpoint: string,
      method = "POST",
      input: unknown;
    if (intent === "save" || intent === "remove") {
      endpoint = `/api/v1/me/favorites/${encodeURIComponent(f.get("listing") ?? "")}`;
      method = "PUT";
      input = { saved: intent === "save" };
    } else if (intent === "settings") {
      endpoint = "/api/v1/me/settings";
      method = "PUT";
      input = {
        review_reminders: f.has("review_reminders"),
        chat_notifications: f.has("chat_notifications"),
        private_profile: f.has("private_profile"),
        appearance: f.get("appearance"),
      };
    } else if (intent === "deletion") {
      endpoint = `/api/v1/me/privacy/${intent}`;
      input = { password: f.get("password") };
    } else if (
      intent &&
      [
        "create",
        "edit",
        "withdraw",
        "reply",
        "report",
        "hide",
        "restore",
        "dismiss_reports",
      ].includes(intent)
    ) {
      endpoint = `/api/v1/booking-reviews/${encodeURIComponent(f.get("booking") ?? "")}`;
      input =
        intent === "create" || intent === "edit"
          ? {
              action: intent,
              quality: Number(f.get("quality")),
              communication: Number(f.get("communication")),
              value_score: Number(f.get("value_score")),
              body: f.get("body"),
              photo_ids: f.getAll("photo"),
            }
          : intent === "reply"
            ? { action: intent, body: f.get("body") }
            : intent === "withdraw"
              ? { action: intent }
              : { action: intent, reason: f.get("reason") };
    } else return data({ error: "Unknown workspace action." }, { status: 422 });
    const r = await identityRequest(
      request,
      endpoint,
      method,
      input,
      false,
      f.get("csrf") ?? "",
    );
    if (!r.response.ok)
      return data(
        { error: message(r.response.status) },
        { status: r.response.status },
      );
    if (intent === "save") return redirect("/workspace#favorites", 303);
    return data({ success: true, intent });
  } catch {
    return data({ error: message(503) }, { status: 503 });
  }
}
