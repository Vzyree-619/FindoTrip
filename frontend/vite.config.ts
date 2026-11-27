import { reactRouter } from "@react-router/dev/vite";
import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";
import { writeProxyUnavailable } from "./server/proxy-error.mjs";
import { browserSecurityHeaders, readBackendOrigin } from "./server/config.mjs";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = readBackendOrigin(env.API_INTERNAL_ORIGIN);
  // Vite reads .env separately; align its SSR process with the dev proxy target.
  process.env.API_INTERNAL_ORIGIN = target;
  return {
    plugins: [
      {
        name: "browser-security-headers",
        configureServer(server) {
          server.middlewares.use((_request, response, next) => {
            for (const [name, value] of Object.entries(
              browserSecurityHeaders,
            )) {
              response.setHeader(name, value);
            }
            next();
          });
        },
      },
      reactRouter(),
    ],
    server: {
      fs: {
        allow: [
          process.cwd(),
          fileURLToPath(new URL("../packages", import.meta.url)),
        ],
      },
      port: 5174,
      strictPort: true,
      proxy: {
        "/api/v1": {
          target,
          changeOrigin: false,
          configure(proxy) {
            proxy.on("error", (_error, _request, response) =>
              writeProxyUnavailable(response),
            );
          },
          // Streaming responses must not be buffered or timed out by this proxy.
          timeout: 0,
          proxyTimeout: 0,
        },
      },
    },
  };
});
