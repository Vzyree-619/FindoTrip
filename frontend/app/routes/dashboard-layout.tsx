import { useEffect, useRef } from "react";
import {
  Link,
  Outlet,
  useLocation,
  useNavigation,
  useNavigationType,
  type MetaFunction,
} from "react-router";
import { useViewer } from "../root";
import { Brand, MenuMark } from "../components/brand";
import { SymbolIcon } from "../components/symbol";
import { Disclosure } from "../components/disclosure";
import type { Viewer } from "../components/site";
import {
  adminSections,
  destinationActive,
  workspaceArea,
  workspaceSections,
  type Area,
} from "../lib/workspace-navigation";
import styles from "../styles/dashboard.css?url";

export const links = () => [{ rel: "stylesheet", href: styles }];
export const headers = () => ({ "Cache-Control": "no-store" });
const destinations = [
  ...adminSections,
  ...workspaceSections("Traveler"),
  ...workspaceSections("Provider"),
].flatMap(([, links]) => links);
export const meta: MetaFunction = ({ location }) => {
  const page = destinations.find(([path]) =>
    destinationActive(location.pathname, path),
  );
  return [{ title: (page?.[1] ?? "Workspace") + " · FindoTrip" }];
};

function Sections({ area, path }: { area: Area; path: string }) {
  return (
    <>
      {workspaceSections(area).map(([label, items]) => (
        <div className="rail-group" key={label}>
          <p>{label}</p>
          <ul>
            {items.map(([to, name, symbol]) => (
              <li key={to}>
                <Link
                  to={to}
                  aria-current={
                    destinationActive(path, to) ? "page" : undefined
                  }
                >
                  <SymbolIcon name={symbol} />
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function AreaMenu({ area, viewer }: { area: Area; viewer: Viewer }) {
  return (
    <Disclosure
      className="area-picker"
      label={
        <>
          {area}
          <SymbolIcon name="down" size={16} />
        </>
      }
    >
      <div className="menu-panel">
        <Link to="/workspace">
          <SymbolIcon name="trail" />
          Traveler workspace
        </Link>
        {viewer.provider && (
          <Link to="/manage">
            <SymbolIcon name="listings" />
            Provider dashboard
          </Link>
        )}
        {viewer.admin && (
          <Link to="/admin/overview">
            <SymbolIcon name="overview" />
            Administration
          </Link>
        )}
        <Link to="/account">
          <SymbolIcon name="person" />
          Account settings
        </Link>
      </div>
    </Disclosure>
  );
}

export default function DashboardLayout() {
  const viewer = useViewer();
  const location = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(location.pathname);
  // Router links update the scroll position but leave keyboard focus behind.
  // Keep native history restoration, inline feedback and filter controls intact.
  useEffect(() => {
    const changedPage = previousPath.current !== location.pathname;
    previousPath.current = location.pathname;
    if (
      navigationType === "POP" ||
      document.activeElement?.matches('[role="alert"]')
    )
      return;
    const target = location.hash
      ? document.getElementById(location.hash.slice(1))
      : changedPage
        ? document.getElementById("main")
        : null;
    if (target?.closest("main") && target.hasAttribute("tabindex"))
      target.focus({ preventScroll: true });
  }, [location, navigationType]);
  const pending = useNavigation().state === "loading";
  const rail = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = rail.current;
    const current = nav?.querySelector('[aria-current="page"]');
    if (!nav || !current) return;
    const reveal = () => {
      const row = current.getBoundingClientRect();
      const bounds = nav.getBoundingClientRect();
      if (row.top < bounds.top || row.bottom > bounds.bottom)
        nav.scrollTop +=
          row.top - bounds.top - (bounds.height - row.height) / 2;
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    reveal();
    return () => observer.disconnect();
  }, [location.pathname, location.search, viewer]);
  if (!viewer) return <Outlet />;
  const path = location.pathname.toLowerCase().replace(/\/+$/, "");
  const area = workspaceArea(path, location.search, viewer);
  const current =
    area === "Administration" && path.startsWith("/bookings/")
      ? "/admin/bookings"
      : path;
  const initials = viewer.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
  return (
    <div className="desk">
      <aside className="rail print:hidden">
        <Brand />
        <nav ref={rail} aria-label={area} className="rail-scroll">
          <Sections area={area} path={current} />
        </nav>
        <Link
          className="rail-help"
          to={area === "Administration" ? "/status" : "/help"}
        >
          <SymbolIcon name={area === "Administration" ? "globe" : "support"} />
          {area === "Administration" ? "System status" : "Help center"}
        </Link>
      </aside>
      <div className="desk-body">
        <header className="desk-bar print:hidden">
          <nav aria-label={area} className="rail-compact">
            <Disclosure
              className="compact-menu"
              label={
                <>
                  <MenuMark />
                  <span className="sr-only">{area} menu</span>
                </>
              }
            >
              <div className="mobile-rail">
                <Sections area={area} path={current} />
              </div>
            </Disclosure>
          </nav>
          <AreaMenu area={area} viewer={viewer} />
          <div className="desk-tools">
            <Link to="/catalog" className="desk-explore">
              <SymbolIcon name="globe" />
              Explore
            </Link>
            <Link
              to="/announcements"
              aria-label="View announcements"
              title="View announcements"
            >
              <SymbolIcon name="broadcast" size={20} />
            </Link>
            <Link to="/account" className="desk-user">
              <span aria-hidden="true" data-initials={initials} />
              <bdi>{viewer.name}</bdi>
              <span className="sr-only"> account</span>
            </Link>
          </div>
          {pending && (
            <span className="loading-mark" role="status">
              <span className="sr-only">Loading page</span>
            </span>
          )}
        </header>
        <div className="desk-content">
          <Outlet />
        </div>
        <footer className="desk-foot print:hidden">
          <span>FindoTrip</span>
          <Link to="/help">Help</Link>
          <Link to="/support">Support</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/accessibility">Accessibility</Link>
        </footer>
      </div>
    </div>
  );
}
