const lists = ["favorites", "eligible", "written"] as const;
export type WorkspaceList = (typeof lists)[number];
export type WorkspacePages = Partial<Record<WorkspaceList, string>>;

export const anchors: Record<WorkspaceList, string> = {
  favorites: "favorites",
  eligible: "reviews",
  written: "written",
};

// Do not carry analytics parameters, export errors or unrelated form values
// into private queue navigation. Rust validates the position and actor.
export function workspacePages(search: string): WorkspacePages {
  const query = new URLSearchParams(search);
  const pages: WorkspacePages = {};
  for (const key of lists) {
    const values = query.getAll(key);
    if (values.length === 0) continue;
    if (values.length !== 1 || !/^[a-zA-Z0-9_.-]{1,100}$/.test(values[0]))
      throw new RangeError("Invalid workspace position");
    pages[key] = values[0];
  }
  return pages;
}

export function workspacePageLink(
  pages: WorkspacePages,
  list: WorkspaceList,
  next?: string | null,
) {
  const query = new URLSearchParams();
  for (const key of lists) {
    const token = key === list ? next : pages[key];
    if (token) query.set(key, token);
  }
  return "/workspace" + (query.size ? "?" + query : "") + "#" + anchors[list];
}
