import { index, route, type RouteConfig } from "@react-router/dev/routes";
export default [
  index("routes/_index.tsx"),
  ...["login", "register", "reset", "account", "providers", "admin"].map(
    (path) => route(path, "routes/account.tsx", { id: path }),
  ),
] satisfies RouteConfig;
