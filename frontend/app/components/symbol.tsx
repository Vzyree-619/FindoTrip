// Small line drawings share the brand's rounded corners. Use alongside visible labels.
const paths = {
  overview: "M3 4h7v9H3zM14 4h7v4h-7zM3 17h7v3H3zM14 12h7v8h-7z",
  approvals: "M7 5H4v16h16V5h-3M8 3h8v4H8zM8 14l3 3 5-6",
  listings:
    "M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM5 13v7h14v-7M10 20v-4h4v4",
  people:
    "M5 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M2 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.8M17 14a6 6 0 0 1 5 6",
  booking: "M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2",
  calendar:
    "M4 5h16v15H4zM8 3v4m8-4v4M4 10h16M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1",
  promo: "m3 4 9-1 9 9-9 9-9-9zM7 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0m4 8 5-5",
  money:
    "M4 7h15v13H4c-1 0-1-1-1-2V7c0-1 .5-2 2-2l11-2v4m5 4h-5a2.5 2.5 0 0 0 0 5h5zM16.5 13.5h.1",
  reports: "M4 20V9m5 11V4m5 16v-7m5 7V7",
  support:
    "M4 14v-3a8 8 0 1 1 16 0v6c0 3-3 4-7 4M4 11H2v6h5v-6H4m16 0h2v6h-5v-6h3",
  chat: "M14 15H9l-5 4V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2zM8 9h6m7 0v12l-4-3h-6",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  flag: "M5 21V4c6-4 9 4 15 0v10c-6 4-10-4-15 0",
  broadcast: "M3 9h5l11-5v15L8 14H3zM8 9v5l2 6H6l-1-6M22 10v3",
  flow: "M4 4h6v5H4zM14 15h6v5h-6zM7 9v6c0 2 1 2.5 3 2.5h4M14 7h6m-3-3v6",
  health: "M2 12h5l3-8 4 16 3-8h5",
  audit: "M3 4v5h5M3 9a9 9 0 1 1 1 8M12 7v5l4 2",
  lookup:
    "M3 10.5a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0m13 5.5 5 5M7 11h2l1-3 2 5 1-2h1",
  careers: "M3 7h18v13H3zM8 7V4h8v3M3 12l9 2 9-2M12 12v4",
  settings:
    "M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  trail:
    "M2 19 9 6l4 8 3-5 6 10zM7 10l2 2 2-2M15 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  person: "M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 20a8 6 0 0 1 16 0z",
  reviews:
    "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-5 3v-3H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM12 7l1.2 2.5L16 10l-2 2 .5 2.5L12 13.2l-2.5 1.3L10 12l-2-2 2.8-.5L12 7Z",
  saved: "M5 4h14v17l-7-5-7 5z",
  globe:
    "M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M3 12h18M12 3c5 4 5 14 0 18-5-4-5-14 0-18Z",
  exchange: "M3 8h16l-4-4m6 12H5l4 4",
  down: "m6 9 6 6 6-6",
  plus: "M4 12h16M12 4v16",
  tour: "M3 19h14a4 4 0 0 0 0-8h-2M7 15s-4-5-4-8a4 4 0 0 1 8 0c0 3-4 8-4 8ZM7 7h.1",
  vehicle: "M3 11h18v7H3zM4 11l2-6h12l2 6M6 14h2m8 0h2M5 18v2m14-2v2",
  property: "m2 11 10-8 10 8M5 10v10h14V10M10 20v-6h4v6",
};
export type SymbolName = keyof typeof paths;
export function SymbolIcon({
  name,
  size = 19,
}: {
  name: SymbolName;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
