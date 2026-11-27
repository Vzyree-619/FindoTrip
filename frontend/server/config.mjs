// Only deployment-controlled config chooses the backend, never request headers/URLs.
export function readBackendOrigin(
  value = "http://127.0.0.1:4000",
  name = "API_INTERNAL_ORIGIN",
) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be an HTTP(S) origin`);
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${name} must be an HTTP(S) origin without credentials or a path`,
    );
  }
  return url.origin;
}

export const browserSecurityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};
