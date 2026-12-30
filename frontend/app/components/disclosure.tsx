import { useLocation } from "react-router";
import type { ReactNode } from "react";

// Native details works before hydration. Replacing it on navigation closes it
// even when a link only changes the query string.
export function Disclosure({
  className,
  label,
  children,
}: {
  className: string;
  label: ReactNode;
  children: ReactNode;
}) {
  const location = useLocation();
  return (
    <details
      key={location.key}
      className={className}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !event.currentTarget.open) return;
        event.preventDefault();
        event.currentTarget.open = false;
        event.currentTarget.querySelector("summary")?.focus();
      }}
    >
      <summary>{label}</summary>
      {children}
    </details>
  );
}
