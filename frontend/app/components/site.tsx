import { Link, NavLink } from "react-router";
import { Arrow, Brand, MenuMark } from "./brand";
import { Disclosure } from "./disclosure";

export type Viewer = {
  id: string;
  name: string;
  admin: boolean;
  provider: boolean;
};

function PublicLinks() {
  return (
    <>
      <NavLink to="/catalog">Explore</NavLink>
      <NavLink to="/date-search">Search dates</NavLink>
      <NavLink to="/tips">Travel tips</NavLink>
      <NavLink to="/help">Help</NavLink>
    </>
  );
}

export function SiteHeader({ viewer }: { viewer: Viewer | null }) {
  return (
    <header className="site-header print:hidden">
      <div className="page-width site-bar">
        <Brand />
        <nav aria-label="Main" className="site-links">
          <PublicLinks />
        </nav>
        <div className="site-actions">
          {viewer ? (
            <>
              <Link className="wide-action" to="/bookings">
                My bookings
              </Link>
              <Link
                className="action"
                to={
                  viewer.admin
                    ? "/admin/overview"
                    : viewer.provider
                      ? "/manage"
                      : "/workspace"
                }
              >
                Dashboard <Arrow />
              </Link>
            </>
          ) : (
            <>
              <Link className="wide-action" to="/login">
                Sign in
              </Link>
              <Link className="action wide-action" to="/register">
                Create account
              </Link>
              <Link className="compact-action" to="/login">
                Sign in
              </Link>
            </>
          )}
          <Disclosure
            className="site-menu"
            label={
              <>
                <MenuMark />
                <span className="sr-only">Main menu</span>
              </>
            }
          >
            <nav aria-label="Mobile" className="menu-panel">
              <PublicLinks />
              {viewer ? (
                <>
                  <Link to="/workspace">Your workspace</Link>
                  <Link to="/bookings">My bookings</Link>
                  <Link to="/account">Account</Link>
                </>
              ) : (
                <Link to="/register">Create account</Link>
              )}
              <Link to="/support">Support</Link>
            </nav>
          </Disclosure>
        </div>
      </div>
    </header>
  );
}
const sections = [
  [
    "Travel",
    [
      ["Explore", "/catalog"],
      ["Weather", "/weather"],
      ["Currency", "/currency"],
      ["Travel tips", "/tips"],
    ],
  ],
  [
    "FindoTrip",
    [
      ["About", "/about"],
      ["Team", "/team"],
      ["Careers", "/careers"],
      ["Press", "/press"],
      ["Investors", "/investors"],
    ],
  ],
  [
    "Help",
    [
      ["Help center", "/help"],
      ["Contact", "/contact"],
      ["Support", "/support"],
      ["Become a provider", "/providers"],
    ],
  ],
  [
    "Policies",
    [
      ["Privacy", "/privacy"],
      ["Cookies", "/cookies"],
      ["Accessibility", "/accessibility"],
    ],
  ],
] as const;
export function SiteFooter() {
  return (
    <footer className="site-footer print:hidden">
      <nav aria-label="Site information" className="page-width footer-sections">
        <Brand />
        {sections.map(([name, links]) => (
          <div key={name}>
            <strong>{name}</strong>
            {links.map(([text, to]) => (
              <Link key={to} to={to}>
                {text}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </footer>
  );
}
