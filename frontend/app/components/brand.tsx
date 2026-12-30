import { Link } from "react-router";

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="FindoTrip home">
      <svg
        aria-hidden="true"
        viewBox="0 0 36 38"
        width="34"
        height="36"
        fill="none"
      >
        <path
          d="M18 36v-5C9 31 2 25 2 16c0-5 2-9 5-12M18 31c6 0 10-2 13-6"
          stroke="currentColor"
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <circle
          cx="19"
          cy="14.5"
          r="11.6"
          stroke="var(--sun)"
          strokeWidth="3.3"
        />
        <path d="m25.5 8-4.1 8.9L12.5 21l4.1-8.9L25.5 8Z" fill="currentColor" />
        <circle cx="19" cy="14.5" r="1.3" fill="var(--paper)" />
      </svg>
      FindoTrip
    </Link>
  );
}

export function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      style={back ? { transform: "rotate(180deg)" } : undefined}
    >
      <path
        d="M3 10h13m-5-5 5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MenuMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden="true"
      fill="none"
    >
      <path
        d="M2 5h16M2 10h16M2 15h10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
