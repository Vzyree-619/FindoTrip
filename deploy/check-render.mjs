// Probe the real TLS edge, including the response headers that browsers and
// search engines see. Only the disposable rehearsal session is used here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { get } from "node:https";
import { brotliDecompressSync } from "node:zlib";

const [caPath, cookiePath] = process.argv.slice(2);
const ca = readFileSync(caPath);
const origin = "https://localhost:3443";
const cookie = readFileSync(cookiePath, "utf8")
  .split(/\r?\n/)
  .map((line) => line.split("\t"))
  .filter((row) => ["findotrip_session", "findotrip_csrf"].includes(row[5]))
  .map((row) => row[5] + "=" + row[6])
  .join("; ");
assert(cookie, "Missing rehearsal cookies");

function request(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = get(origin + path, { ca, family: 4, headers }, (res) => {
      const chunks = [];
      res.on("error", reject);
      res.on("data", (part) => chunks.push(part));
      res.on("end", () =>
        resolve({
          code: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks),
        }),
      );
    });
    req.setTimeout(5000, () => req.destroy(new Error("Edge probe timed out")));
    req.on("error", reject);
  });
}

const catalog = await request("/catalog?utm_source=smoke");
assert.equal(catalog.code, 200);
const publicHtml = catalog.body.toString();
assert(
  publicHtml.includes('rel="canonical" href="' + origin + '/catalog"'),
  "Incorrect catalog canonical",
);
assert(
  !publicHtml.includes('name="robots" content="noindex"'),
  "Catalog excluded from discovery",
);
assert(
  !/\/assets\/(?:dashboard|workspace|admin-|symbol-)/.test(publicHtml),
  "Private assets in discovery HTML",
);

const path = publicHtml.match(/href="(\/assets\/styles-[\w-]+\.css)"/)?.[1];
assert(path, "No stylesheet in server HTML");
const source = await request(path, { "accept-encoding": "identity" });
const compressed = await request(path, {
  "accept-encoding": "gzip, deflate, br, zstd",
});
assert.equal(source.code, 200);
assert.equal(compressed.code, 200);
assert.equal(compressed.headers["content-encoding"], "br");
assert.match(compressed.headers.vary ?? "", /accept-encoding/i);
assert.match(compressed.headers["cache-control"] ?? "", /immutable/);
assert(
  brotliDecompressSync(compressed.body).equals(source.body),
  "CSS changed in transit",
);

for (const signedIn of [true, false]) {
  const response = await request("/workspace", signedIn ? { cookie } : {});
  assert.equal(response.code, signedIn ? 200 : 401);
  assert.match(response.headers["cache-control"] ?? "", /no-store/);
  const html = response.body.toString();
  // A failed check must not log private HTML, credentials or session data.
  assert(
    html.includes('name="robots" content="noindex"'),
    "Workspace missing indexing restriction",
  );
  assert(!html.includes('rel="canonical"'), "Workspace has a canonical URL");
  assert(html.includes("Deployment Smoke") === signedIn, "Wrong user at edge");
}
console.log(
  "HTTPS discovery, compressed CSS and private page isolation passed.",
);
