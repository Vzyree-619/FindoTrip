import { Link } from "react-router";
import { Arrow } from "./brand";
import {
  workspacePageLink,
  type WorkspaceList,
  type WorkspacePages,
} from "../lib/workspace-pages";

const labels: Record<WorkspaceList, string> = {
  favorites: "saved listings",
  eligible: "completed trips",
  written: "reviews",
};

export function WorkspacePager({
  list,
  pages,
  next,
}: {
  list: WorkspaceList;
  pages: WorkspacePages;
  next?: string | null;
}) {
  if (!next && !pages[list]) return null;
  const label = labels[list];
  return (
    <nav className="workspace-pages" aria-label={"Browse " + label}>
      {pages[list] && (
        <Link className="text-link" to={workspacePageLink(pages, list)}>
          Newest {label}
        </Link>
      )}
      {next && (
        <Link
          className="text-link"
          rel="next"
          to={workspacePageLink(pages, list, next)}
        >
          Older {label} <Arrow />
        </Link>
      )}
    </nav>
  );
}
