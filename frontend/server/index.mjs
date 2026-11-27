import express from "express";
import { createRequestHandler } from "@react-router/express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { writeProxyUnavailable } from "./proxy-error.mjs";
import { browserSecurityHeaders, readBackendOrigin } from "./config.mjs";

const target = readBackendOrigin(process.env.API_INTERNAL_ORIGIN);
const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || "127.0.0.1";
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be between 1 and 65535");
}
const app = express();
app.disable("x-powered-by");
app.use((_request, response, next) => {
  response.set(browserSecurityHeaders);
  next();
});
const publicOrigin = process.env.WEB_PUBLIC_ORIGIN
  ? new URL(
      readBackendOrigin(process.env.WEB_PUBLIC_ORIGIN, "WEB_PUBLIC_ORIGIN"),
    )
  : null;
if (publicOrigin?.protocol === "https:") {
  // The listener is private behind the TLS edge. Use its configured origin for React Router.
  app.set("trust proxy", 1);
  app.use((request, _response, next) => {
    request.headers["x-forwarded-proto"] = "https";
    request.headers["x-forwarded-host"] = publicOrigin.host;
    next();
  });
}
app.use(
  createProxyMiddleware({
    pathFilter: (path) => path === "/api/v1" || path.startsWith("/api/v1/"),
    target,
    changeOrigin: false,
    proxyTimeout: 0,
    timeout: 0,
    on: {
      error(_error, _request, response) {
        writeProxyUnavailable(response);
      },
    },
  }),
);
app.use(
  "/assets",
  express.static("build/client/assets", { immutable: true, maxAge: "1y" }),
);
app.use(express.static("build/client", { maxAge: "1h" }));
const build = await import("../build/server/index.js");
app.all("*", createRequestHandler({ build, mode: "production" }));
const server = app.listen(port, host, () => {
  console.log(`FindoTrip frontend listening on http://${host}:${port}`);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
