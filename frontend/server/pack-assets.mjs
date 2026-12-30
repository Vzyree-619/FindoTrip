import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

// Keep encoded representations outside express.static's public directory.
// Only immutable, generated assets qualify. Never compress sessions, APIs or SSE here.
const input = new URL("../build/client/assets/", import.meta.url);
const output = new URL("../build/encoded/", import.meta.url);
await mkdir(output, { recursive: true });
let count = 0;
for (const name of await readdir(input)) {
  if (!/^[\w.-]+\.(css|js|svg)$/.test(name)) continue;
  const source = await readFile(new URL(name, input));
  if (source.length < 512) continue;
  const gzip = gzipSync(source, { level: 9 });
  const brotli = brotliCompressSync(source, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  });
  if (Math.max(gzip.length, brotli.length) >= source.length) continue;
  await writeFile(new URL(name + ".br", output), brotli);
  await writeFile(new URL(name + ".gzip", output), gzip);
  count++;
}
console.log("Prepared Brotli and gzip for", count, "public assets");
