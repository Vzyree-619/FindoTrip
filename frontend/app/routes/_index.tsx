import { data, Form, useLoaderData, type MetaFunction } from "react-router";
import { foundationStatus } from "../lib/backend.server.ts";

export const meta: MetaFunction = () => [
  { title: "FindoTrip · System status" },
  {
    name: "description",
    content: "Current availability of FindoTrip web, API, and database.",
  },
];
export const headers = () => ({ "Cache-Control": "no-store" });

export async function loader() {
  return data(await foundationStatus(), { headers: headers() });
}
export default function Foundation() {
  const status = useLoaderData<typeof loader>();
  return (
    <div className="min-h-screen bg-cream">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <img
            src="/brand/FindoTripLogo.png"
            width="146"
            height="42"
            alt="FindoTrip"
            className="h-10 w-auto"
          />
          <a
            href="/account"
            className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-forest"
          >
            Your account
          </a>
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-6 py-14 md:py-20"
      >
        <h1 className="text-4xl font-semibold leading-tight text-slate-950 md:text-5xl">
          System status
        </h1>
        <section
          className="mt-8 grid gap-5 md:grid-cols-3"
          aria-label="System status"
          aria-live="polite"
        >
          <StatusCard
            title="React Router frontend"
            label="Serving this page"
            healthy
            detail="Page rendering and API transport belong to this application."
          />
          <StatusCard
            title="Rust API"
            label={status.api.state === "up" ? "Reachable" : "Unavailable"}
            healthy={status.api.state === "up"}
            detail={
              status.api.version
                ? `Backend version ${status.api.version}`
                : "Start the Rust API to check this connection."
            }
          />
          <StatusCard
            title="PostgreSQL"
            label={status.database.state === "up" ? "Ready" : "Not confirmed"}
            healthy={status.database.state === "up"}
            detail={status.database.detail}
          />
        </section>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            Checked{" "}
            <time dateTime={status.checkedAt}>
              {status.checkedAt.replace("T", " ").replace(/\.\d+Z$/, " UTC")}
            </time>
          </p>
          <Form method="get" action="/status">
            <button
              type="submit"
              className="rounded-lg bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              Check connection
            </button>
          </Form>
        </div>
      </main>
      <footer className="mx-auto max-w-6xl px-6 pb-8 text-sm text-slate-500">
        FindoTrip ·{" "}
        <a href="/api/v1/version" className="underline">
          API version endpoint
        </a>
      </footer>
    </div>
  );
}
function StatusCard({
  title,
  label,
  healthy,
  detail,
}: {
  title: string;
  label: string;
  healthy: boolean;
  detail: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-sm font-medium text-slate-500">{title}</h2>
      <p className="mt-4 flex items-center gap-2 text-xl font-semibold">
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 rounded-full ${healthy ? "bg-emerald-600" : "bg-amber-500"}`}
        />
        {label}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{detail}</p>
    </article>
  );
}
