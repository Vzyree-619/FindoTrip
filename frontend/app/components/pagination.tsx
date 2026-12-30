import { Link } from "react-router";
import type { components } from "../api/schema";

export function Pagination({
  page,
  query,
}: {
  page: Pick<components["schemas"]["ListingsPage"], "page" | "has_more">;
  query: Record<string, string>;
}) {
  if (page.page === 1 && !page.has_more) return null;
  const target = (number: number) =>
    "?" + new URLSearchParams({ ...query, page: String(number) });
  return (
    <nav aria-label="Pagination" className="pagination">
      {page.page > 1 && (
        <Link to={target(page.page - 1)} rel="prev">
          Previous
        </Link>
      )}
      <span>Page {page.page}</span>
      {page.has_more && (
        <Link to={target(page.page + 1)} rel="next">
          Next
        </Link>
      )}
    </nav>
  );
}
