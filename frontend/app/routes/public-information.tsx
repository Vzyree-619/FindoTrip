import { Link, useLocation, type MetaFunction } from "react-router";

type InformationPage = {
  title: string;
  description: string;
  sections: Array<{
    title: string;
    text: string;
    href: string;
    link: string;
    download?: boolean;
    extra?: { href: string; link: string };
  }>;
};

const pages = {
  "/about": {
    title: "About FindoTrip",
    description:
      "Find places to stay, vehicles to rent, and tours in Pakistan.",
    sections: [
      {
        title: "Plan a trip",
        text: "Browse listings or search by travel dates. Each listing describes the service and its booking terms.",
        href: "/date-search",
        link: "Search by date",
      },
      {
        title: "List a service",
        text: "Create an account and apply to become a provider. Once approved, you can submit listings for review.",
        href: "/providers",
        link: "Provider applications",
      },
      {
        title: "Work with FindoTrip",
        text: "Send a partnership inquiry to tell us about your organization and proposed collaboration.",
        href: "/partners",
        link: "Send a partnership inquiry",
      },
    ],
  },
  "/team": {
    title: "The FindoTrip team",
    description:
      "Find the right FindoTrip contact for support, partnerships, and careers.",
    sections: [
      {
        title: "Get help with a trip",
        text: "Contact support for help with a booking, listing, or account.",
        href: "/support",
        link: "Contact support",
      },
      {
        title: "Work with the team",
        text: "Tell us about a proposed collaboration or browse open roles.",
        href: "/partners",
        link: "Send a partnership inquiry",
        extra: { href: "/careers", link: "See open roles" },
      },
    ],
  },
  "/investors": {
    title: "Investor inquiries",
    description: "Contact FindoTrip about investment and due diligence.",
    sections: [
      {
        title: "Contact FindoTrip",
        text: "Include your organization, the nature of your inquiry, and the best way to reach you. Use the initial inquiry to request a follow-up before sharing confidential material.",
        href: "/contact",
        link: "Send an investor inquiry",
      },
      {
        title: "Learn about the marketplace",
        text: "Explore how travelers and providers use FindoTrip to book and offer travel services in Pakistan.",
        href: "/about",
        link: "About FindoTrip",
      },
    ],
  },
  "/cookies": {
    title: "Cookies and browser storage",
    description:
      "Learn how FindoTrip uses browser storage for account sessions and chat drafts.",
    sections: [
      {
        title: "Account sessions",
        text: "FindoTrip uses a session cookie to keep you signed in. You can sign out this browser or review and end other sessions from your account.",
        href: "/account",
        link: "Manage account sessions",
      },
      {
        title: "Unsent chat drafts",
        text: "FindoTrip may keep queued chat drafts in this browser until they are sent or discarded. Clearing site data in your browser removes local drafts and can sign you out.",
        href: "/privacy",
        link: "Privacy and account data",
      },
    ],
  },
  "/help": {
    title: "FindoTrip Help",
    description:
      "Find help with bookings, account access, and contacting support.",
    sections: [
      {
        title: "Manage a booking",
        text: "Open your booking to check its status, see the cancellation terms, send a message, or download a calendar event once it is confirmed.",
        href: "/bookings",
        link: "View bookings",
      },
      {
        title: "Reset a password",
        text: "Request a password reset using the email address associated with your account.",
        href: "/reset",
        link: "Reset password",
      },
      {
        title: "Ask for help",
        text: "Sign in to open a support ticket for a booking, listing, or account issue. If you cannot sign in, use visitor support.",
        href: "/tickets",
        link: "Open support tickets",
        extra: { href: "/support", link: "Visitor support" },
      },
      {
        title: "Give feedback or report a problem",
        text: "Use the contact form to share suggestions or report a site issue for staff review.",
        href: "/feedback",
        link: "Share feedback",
        extra: { href: "/report", link: "Report a site issue" },
      },
    ],
  },
  "/tips": {
    title: "Travel tips",
    description: "Plan a stay, vehicle rental, or guided tour in Pakistan.",
    sections: [
      {
        title: "Search with your actual dates",
        text: "Enter your travel dates and the number of rooms, vehicles, or seats you need. Compare the total price for the same dates and quantity before choosing a listing.",
        href: "/date-search",
        link: "Search by date",
      },
      {
        title: "Check the details before booking",
        text: "For a stay, check check-in and check-out times. For a rental, confirm pickup, driver arrangements, and deposit terms. For a tour, check the meeting point, duration, and what the operator includes.",
        href: "/catalog",
        link: "Browse listings",
      },
      {
        title: "Keep your booking details handy",
        text: "Review the cancellation terms on your booking. Once it is confirmed, save the voucher and download the calendar event so you can refer to the schedule while traveling.",
        href: "/bookings",
        link: "View bookings",
      },
      {
        title: "Ask about changes before you travel",
        text: "If your plans change, check your booking before making new arrangements. Use the booking conversation for questions about the service, or open a support ticket if you need help with the reservation.",
        href: "/tickets",
        link: "Open support tickets",
      },
      {
        title: "Check the weather before leaving",
        text: "Look up the forecast for your destination when planning outdoor travel.",
        href: "/weather",
        link: "Check travel weather",
      },
      {
        title: "Estimate your trip budget",
        text: "Convert a quoted price in Pakistani rupees to an approximate amount in another currency.",
        href: "/currency",
        link: "Estimate in another currency",
      },
    ],
  },
  "/press": {
    title: "Press and media",
    description:
      "FindoTrip helps travelers discover stays, vehicle rentals, and guided tours in Pakistan.",
    sections: [
      {
        title: "FindoTrip logo",
        text: "Download the PNG logo used on the FindoTrip website.",
        href: "/brand/FindoTripLogo.png",
        link: "Download the FindoTrip logo",
        download: true,
      },
      {
        title: "Media inquiries",
        text: "For coverage, interviews, or questions about FindoTrip, include your publication and any deadline in your inquiry.",
        href: "/contact",
        link: "Send a media inquiry",
      },
    ],
  },
  "/privacy": {
    title: "Privacy and account data",
    description:
      "Find the controls for your account data and signed-in devices.",
    sections: [
      {
        title: "Download your account data",
        text: "Open the Privacy section in your workspace and confirm your password to download your account data as a JSON file. Store the file somewhere private.",
        href: "/workspace#privacy",
        link: "Open privacy tools",
      },
      {
        title: "Request account deletion",
        text: "Use the Privacy section to request deletion and confirm your password. The workspace shows when your request is pending retention review.",
        href: "/workspace#privacy",
        link: "View deletion controls",
      },
      {
        title: "Review signed-in devices",
        text: "Open Account to review your sessions and sign out devices you no longer use.",
        href: "/account",
        link: "Manage account sessions",
      },
      {
        title: "Ask a privacy question",
        text: "Use the contact form for questions about your account data.",
        href: "/contact",
        link: "Contact FindoTrip",
      },
    ],
  },
  "/accessibility": {
    title: "Accessibility",
    description: "Get help using FindoTrip and report accessibility barriers.",
    sections: [
      {
        title: "Navigate the site",
        text: "The first link on each page lets keyboard users skip to the main content. You can change your appearance preference in your account.",
        href: "/workspace",
        link: "Account preferences",
      },
      {
        title: "Report a barrier",
        text: "Tell support which page you were using and which action you could not complete. If relevant, include your browser and assistive technology.",
        href: "/support",
        link: "Contact support",
      },
    ],
  },
};

function informationPage(pathname: string): InformationPage {
  const path = pathname.toLowerCase().replace(/\/+$/, "");
  if (
    path === "/about" ||
    path === "/team" ||
    path === "/investors" ||
    path === "/cookies" ||
    path === "/accessibility" ||
    path === "/tips" ||
    path === "/privacy" ||
    path === "/press"
  )
    return pages[path];
  return pages["/help"];
}

export const meta: MetaFunction = ({ location }) => {
  const { title, description } = informationPage(location.pathname);
  return [
    { title: title.includes("FindoTrip") ? title : title + " · FindoTrip" },
    { name: "description", content: description },
  ];
};

export default function PublicInformation() {
  const page = informationPage(useLocation().pathname);
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-6 px-6 py-10"
    >
      <Link to="/" className="underline">
        FindoTrip home
      </Link>
      <h1 className="text-3xl font-semibold">{page.title}</h1>
      <p>{page.description}</p>
      {page.sections.map((section) => (
        <section key={section.title} className="account-card space-y-3">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          <p>{section.text}</p>
          <div className="flex flex-wrap gap-4">
            {section.download ? (
              <a href={section.href} download className="underline">
                {section.link}
              </a>
            ) : (
              <Link to={section.href} className="underline">
                {section.link}
              </Link>
            )}
            {section.extra && (
              <Link to={section.extra.href} className="underline">
                {section.extra.link}
              </Link>
            )}
          </div>
        </section>
      ))}
    </main>
  );
}
