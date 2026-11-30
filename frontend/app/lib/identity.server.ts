import { readBackendOrigin } from "../../server/config.mjs";

export function publicOrigin() {
  return readBackendOrigin(
    process.env.WEB_PUBLIC_ORIGIN ?? "http://127.0.0.1:5174",
  );
}
export function csrfCookie(request: Request) {
  return (
    request.headers
      .get("Cookie")
      ?.split(";")
      .map((v) => v.trim())
      .find((v) => v.startsWith("findotrip_csrf="))
      ?.slice("findotrip_csrf=".length) ?? ""
  );
}
/** Fixed upstream, bounded response, raw Set-Cookie forwarding for SSR actions. */
export async function identityRequest(
  request: Request,
  path: string,
  method = "GET",
  input?: unknown,
  anonymous = false,
  csrf?: string,
  redirectMode: RequestRedirect = "error",
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(
      new URL(path, readBackendOrigin(process.env.API_INTERNAL_ORIGIN)),
      {
        method,
        redirect: redirectMode,
        cache: "no-store",
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...(input === undefined
            ? {}
            : { "Content-Type": "application/json" }),
          ...(anonymous ? {} : { Cookie: request.headers.get("Cookie") ?? "" }),
          ...(method === "GET" ? {} : { Origin: publicOrigin() }),
          ...(csrf ? { "X-CSRF-Token": csrf } : {}),
        },
        ...(input === undefined ? {} : { body: JSON.stringify(input) }),
      },
    );
    const body: unknown =
      redirectMode === "manual" && response.status === 303
        ? null
        : await response.json();
    return { response, body };
  } finally {
    clearTimeout(timeout);
  }
}

export async function readIdentityForm(request: Request, maxBytes = 16384) {
  if (
    !request.headers
      .get("Content-Type")
      ?.startsWith("application/x-www-form-urlencoded")
  )
    throw new Error("Unsupported form");
  const reader = request.body?.getReader();
  if (!reader) return new URLSearchParams();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("Form too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return new URLSearchParams(new TextDecoder().decode(bytes));
}
