import type { LoaderFunctionArgs } from "react-router";
import { createApiClient } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";
import { publicOrigin } from "../lib/identity.server";

const publicPages = [
  "/",
  "/catalog",
  "/contact",
  "/date-search",
  "/about",
  "/careers",
  "/help",
  "/accessibility",
  "/tips",
  "/weather",
  "/currency",
  "/privacy",
  "/press",
  "/team",
  "/investors",
  "/cookies",
];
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

const listingsPerPage = 50;

export async function loader({ request }: LoaderFunctionArgs) {
  const origin = publicOrigin();
  const headers = new Headers({ "Cache-Control": "public, max-age=300" });
  const path = new URL(request.url).pathname.toLowerCase().replace(/\/+$/, "");
  if (path === "/robots.txt") {
    headers.set("Content-Type", "text/plain; charset=utf-8");
    return new Response(
      [
        "User-agent: *",
        // Catalog photos live under the API prefix. Access to each image
        // still depends on publication and the API's media policy.
        "Allow: /api/v1/media/",
        "Disallow: /api/v1/media/uploads",
        ...disallowedPaths.map((path) => "Disallow: " + path),
        "",
        "Sitemap: " + origin + "/sitemap.xml",
        "",
      ].join("\n"),
      { headers },
    );
  }

  let paths = publicPages;
  let container = "urlset";
  let entry = "url";
  if (path !== "/sitemap-pages.xml") {
    const page = new URL(request.url).searchParams.get("page") ?? "";
    if (
      path === "/sitemap-listings.xml" &&
      !/^(?:[1-9][0-9]{0,3}|10000)$/.test(page)
    )
      return new Response("Sitemap page not found.", { status: 404 });
    try {
      const client = createApiClient({
        origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
      });
      if (path === "/sitemap-listings.xml") {
        const { data } = await client.catalog(
          `page=${page}&per_page=${listingsPerPage}`,
        );
        if (!data.items.length)
          return new Response("Sitemap page not found.", { status: 404 });
        paths = data.items.map(
          (listing) => "/listings/" + encodeURIComponent(listing.id),
        );
      } else {
        const { data } = await client.catalog("per_page=1");
        const pages = Math.ceil(data.total / listingsPerPage);
        if (!Number.isInteger(pages) || pages < 0 || pages > 10000)
          throw new Error("Catalog pagination is outside sitemap limits.");
        container = "sitemapindex";
        entry = "sitemap";
        paths = [
          "/sitemap-pages.xml",
          ...Array.from(
            { length: pages },
            (_, index) => "/sitemap-listings.xml?page=" + (index + 1),
          ),
        ];
      }
    } catch {
      return new Response("Sitemap is temporarily unavailable.", {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }
  }

  headers.set("Content-Type", "application/xml; charset=utf-8");
  const urls = paths.map((path) => {
    const url = (origin + path)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&apos;");
    return `  <${entry}><loc>${url}</loc></${entry}>`;
  });
  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<${container} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
      ...urls,
      `</${container}>`,
      "",
    ].join("\n"),
    { headers },
  );
}
