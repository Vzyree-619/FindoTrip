import { index, route, type RouteConfig } from "@react-router/dev/routes";
export default [
  index("routes/catalog.tsx", { id: "home" }),
  route("status", "routes/_index.tsx"),
  ...[
    "catalog",
    "listings/:id",
    "hosts/:id",
    "manage",
    "manage/new/:kind",
    "manage/:id",
    "listing-review",
  ].map((path) => route(path, "routes/catalog.tsx", { id: path })),
  ...["login", "register", "reset", "account", "providers", "admin"].map(
    (path) => route(path, "routes/account.tsx", { id: path }),
  ),
] satisfies RouteConfig;
