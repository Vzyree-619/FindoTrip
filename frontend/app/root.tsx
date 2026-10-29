import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
} from "react-router";
import type { LinksFunction } from "react-router";
import styles from "./styles.css?url";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: styles },
  { rel: "icon", href: "/favicon.ico" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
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
    <main id="main" className="mx-auto max-w-3xl px-6 py-24">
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
        Return to system status
      </a>
    </main>
  );
}
