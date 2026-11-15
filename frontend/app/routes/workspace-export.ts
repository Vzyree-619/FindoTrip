import { redirect, type ActionFunctionArgs } from "react-router";
import {
  identityRequest,
  publicOrigin,
  readIdentityForm,
} from "../lib/identity.server";

export async function action({ request }: ActionFunctionArgs) {
  if (request.headers.get("Origin") !== publicOrigin()) {
    return new Response("Security check failed.", { status: 403 });
  }
  try {
    const form = await readIdentityForm(request, 4096);
    const { response, body } = await identityRequest(
      request,
      "/api/v1/me/privacy/export",
      "POST",
      { password: form.get("password") },
      false,
      form.get("csrf") ?? "",
    );
    if (!response.ok)
      return redirect("/workspace?export_failed=1#privacy", 303);
    return new Response(JSON.stringify(body, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="findotrip-data.json"',
        "Cache-Control": "no-store, private",
      },
    });
  } catch {
    return redirect("/workspace?export_failed=1#privacy", 303);
  }
}
