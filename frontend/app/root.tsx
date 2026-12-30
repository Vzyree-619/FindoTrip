import {
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  data,
  isRouteErrorResponse,
  useLocation,
  useMatches,
  useRouteError,
  useRouteLoaderData,
  type LinksFunction,
  type LoaderFunctionArgs,
} from "react-router";
import { csrfCookie, publicOrigin } from "./lib/identity.server";
import { canonicalLocation } from "./lib/discovery";
import { serverClient } from "./lib/client.server";
import { SiteFooter, SiteHeader, type Viewer } from "./components/site";
import styles from "./styles.css?url";
import font from "./assets/dm-sans-latin.woff2?url";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: styles },
  {
    rel: "preload",
    href: font,
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
    fetchPriority: "low",
  },
  { rel: "icon", type: "image/svg+xml", href: "/brand/compass.svg" },
];

export const headers = () => ({ "Cache-Control": "no-store" });
export async function loader({ request }: LoaderFunctionArgs) {
  let viewer: Viewer | null = null;
  let theme = "system";
  if (csrfCookie(request)) {
    try {
      const { data: me } = await serverClient(request).me();
      theme = me.preferences.appearance ?? "system";
      viewer = {
        id: me.id,
        name: me.display_name,
        admin: me.is_admin,
        provider: me.capabilities.length > 0,
      };
    } catch {
      // Navigation is optional. Each restricted loader still checks access with Rust.
    }
  }
  return data(
    { theme, viewer, origin: publicOrigin() },
    { headers: headers() },
  );
}
export function useViewer() {
  return useRouteLoaderData<typeof loader>("root")?.viewer ?? null;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const root = useRouteLoaderData<typeof loader>("root");
  const matches = useMatches();
  const location = useLocation();
  const error = useRouteError();
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const dashboard = matches.some((match) => match.id === "dashboard");
  const privatePage =
    dashboard ||
    [
      "/login",
      "/reset",
      "/register",
      "/account-appeal",
      "/support",
      "/status",
    ].includes(path.toLowerCase());
  const last = matches.at(-1)?.data;
  const failed =
    !!error ||
    !!(last && typeof last === "object" && "error" in last && last.error);
  const target = canonicalLocation(path, location.search);
  const filtered = target.filtered;
  const canonical =
    !privatePage && !failed && root && root.origin + target.path;
  return (
    <html lang="en" data-theme={root?.theme ?? "system"}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#103e36" />
        {error ? (
          <title>
            {isRouteErrorResponse(error) && error.status === 404
              ? "Page not found · FindoTrip"
              : "Page unavailable · FindoTrip"}
          </title>
        ) : (
          <Meta />
        )}
        {(failed || privatePage || filtered) && (
          <meta name="robots" content="noindex" />
        )}
        {canonical && <link rel="canonical" href={canonical} />}
        <Links />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
export default function App() {
  const viewer = useViewer();
  const dashboard = useMatches().some((match) => match.id === "dashboard");
  if (dashboard && viewer) return <Outlet />;
  return (
    <>
      <SiteHeader viewer={viewer} />
      <Outlet />
      <SiteFooter />
    </>
  );
}
export function ErrorBoundary() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-3xl px-6 py-24">
      <p className="eyebrow">FindoTrip</p>
      <h1>{missing ? "Page not found" : "We couldn’t load this page"}</h1>
      <p className="mt-4 text-slate-600">
        {missing
          ? "This link may be out of date. You can search the catalog for another trip."
          : "Please try again in a moment."}
      </p>
      <Link to="/" className="action mt-8">
        Return to FindoTrip
      </Link>
    </main>
  );
}
