import type { LoaderFunctionArgs } from "react-router";
import { publicOrigin } from "../lib/identity.server";

const publicPages = ["/", "/date-search", "/about", "/help", "/accessibility"];
const disallowedPaths = [
  "/account",
  "/admin",
  "/announcements",
  "/api/",
  "/bookings",
  "/chat",
  "/checkout",
  "/finance",
  "/inventory",
  "/listing-review",
  "/manage",
  "/providers",
  "/quotes",
  "/staff/",
  "/tickets",
  "/workspace",
];

export function loader({ request }: LoaderFunctionArgs) {
  const origin = publicOrigin();
  const headers = new Headers({ "Cache-Control": "public, max-age=300" });
  const path = new URL(request.url).pathname.toLowerCase().replace(/\/+$/, "");
  if (path === "/robots.txt") {
    headers.set("Content-Type", "text/plain; charset=utf-8");
    return new Response(
      [
        "User-agent: *",
        ...disallowedPaths.map((path) => "Disallow: " + path),
        "",
        "Sitemap: " + origin + "/sitemap.xml",
        "",
      ].join("\n"),
      { headers },
    );
  }

  headers.set("Content-Type", "application/xml; charset=utf-8");
  const urls = publicPages.map((path) => {
    const url = (origin + path)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&apos;");
    return "  <url><loc>" + url + "</loc></url>";
  });
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      "</urlset>",
      "",
    ].join("\n"),
    { headers },
  );
}
