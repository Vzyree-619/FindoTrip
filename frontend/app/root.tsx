import {
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
  useRouteLoaderData,
} from "react-router";
import type { LinksFunction, LoaderFunctionArgs } from "react-router";
import { csrfCookie, identityRequest } from "./lib/identity.server";
import type { components } from "./api/schema";
import styles from "./styles.css?url";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: styles },
  { rel: "icon", href: "/favicon.ico" },
];

export async function loader({ request }: LoaderFunctionArgs) {
  if (csrfCookie(request)) {
    try {
      const result = await identityRequest(request, "/api/v1/me");
      if (result.response.ok)
        return {
          theme: (result.body as components["schemas"]["MeResponse"]).data
            .preferences.appearance,
        };
    } catch {
      // The page loader handles its own access and availability state.
    }
  }
  return { theme: "system" };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");
  return (
    <html lang="en" data-theme={data?.theme ?? "system"}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
        <footer className="mx-auto max-w-6xl px-6 py-6 pb-16 print:hidden">
          <nav aria-label="Site information" className="flex flex-wrap gap-4">
            <Link to="/about" className="underline">
              About
            </Link>
            <Link to="/team" className="underline">
              Team
            </Link>
            <Link to="/careers" className="underline">
              Careers
            </Link>
            <Link to="/contact" className="underline">
              Contact
            </Link>
            <Link to="/help" className="underline">
              Help
            </Link>
            <Link to="/tips" className="underline">
              Travel tips
            </Link>
            <Link to="/press" className="underline">
              Press
            </Link>
            <Link to="/investors" className="underline">
              Investors
            </Link>
            <Link to="/privacy" className="underline">
              Privacy
            </Link>
            <Link to="/cookies" className="underline">
              Cookies
            </Link>
            <Link to="/accessibility" className="underline">
              Accessibility
            </Link>
          </nav>
        </footer>
        <a
          href="/support"
          className="fixed bottom-4 right-4 z-20 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-white shadow print:hidden"
        >
          Support
        </a>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
export default function App() {
  return <Outlet />;
}
export function ErrorBoundary() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-3xl px-6 py-24">
      <p className="eyebrow">FindoTrip</p>
      <h1 className="mt-4 text-3xl font-semibold">
        {missing ? "Page not found" : "We couldn’t load this page"}
      </h1>
      <p className="mt-4 text-slate-600">
        {missing
          ? "This page is not part of the new application yet."
          : "Please try again. No internal error details are shown here."}
      </p>
      <a href="/" className="mt-8 inline-block text-forest underline">
        Return to FindoTrip
      </a>
    </main>
  );
}
