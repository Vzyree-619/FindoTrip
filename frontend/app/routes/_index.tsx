import { data, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import { foundationStatus } from "../lib/backend.server.ts";

export const meta: MetaFunction = () => [
  { title: "FindoTrip · System foundation" },
  {
    name: "description",
    content:
      "Development status of the separate FindoTrip frontend and Rust API.",
  },
];
export async function loader({ request }: LoaderFunctionArgs) {
  return data(await foundationStatus(request), {
    headers: { "Cache-Control": "no-store" },
  });
}
export default function Foundation() {
  const initial = useLoaderData<typeof loader>();
  const refresh = useFetcher<typeof loader>();
  const status = refresh.data ?? initial;
  const busy = refresh.state !== "idle";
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
        <div className="max-w-2xl">
          <p className="eyebrow">A new foundation for travel</p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-slate-950 md:text-5xl">
            Separate applications.
            <br />
            One connected platform.
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-slate-600">
            The React Router web frontend and Rust API are being rebuilt
            independently. This page checks their connection and the database
            schema.
          </p>
        </div>
        <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
          <strong>Foundation verification.</strong> This page reports the live
          API and database connection. Account access and provider enrollment
          are now available through Your account. Bookings arrive in later
          phases.
        </div>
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
          <button
            type="button"
            onClick={() => refresh.load("/status")}
            disabled={busy}
            className="rounded-lg bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
          >
            {busy ? "Checking…" : "Check connection"}
          </button>
        </div>
        <section className="mt-14 grid gap-8 border-t border-slate-200 pt-9 md:grid-cols-2">
          <div>
            <h2 className="text-lg font-semibold">Clear ownership</h2>
            <p className="mt-3 leading-relaxed text-slate-600">
              Rust will own identity, inventory, pricing, bookings, payments,
              and persistence. The web frontend owns pages and browser
              interactions; native clients use the same JSON API.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-semibold">Built in phases</h2>
            <p className="mt-3 leading-relaxed text-slate-600">
              Account access and provider enrollment use the shared Rust API.
              Each feature will be implemented and verified in its own phase.
            </p>
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-6 pb-8 text-sm text-slate-500">
        FindoTrip · Foundation contract 0.1.0 ·{" "}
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
