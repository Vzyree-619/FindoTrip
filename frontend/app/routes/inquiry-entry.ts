import { redirect, type LoaderFunctionArgs } from "react-router";

export function loader({ request }: LoaderFunctionArgs) {
  const path = new URL(request.url).pathname.toLowerCase().replace(/\/+$/, "");
  switch (path) {
    case "/partners":
      return redirect("/contact?category=partnership", 301);
    case "/feedback":
      return redirect("/contact?category=feedback", 301);
    case "/report":
      return redirect("/contact?category=issue", 301);
    default:
      return new Response(null, { status: 404 });
  }
}
