import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { extname } from "node:path";
import express from "express";
import Negotiator from "negotiator";

const root = fileURLToPath(new URL("../build/encoded/", import.meta.url));
const variants = new Set(readdirSync(root));
const cache = { immutable: true, maxAge: "1y" };
const plain = express.static("build/client/assets", cache);

export function immutableAssets(request, response, next) {
  const name = request.path.slice(1);
  if (
    !["GET", "HEAD"].includes(request.method) ||
    !variants.has(name + ".br") ||
    !variants.has(name + ".gzip")
  )
    return plain(request, response, next);

  response.vary("Accept-Encoding");
  // Browsers often list gzip first even when Brotli has the same weight.
  // Respect explicit q values and exclusions before choosing the smaller file.
  const encoding = new Negotiator(request).encoding(
    ["br", "gzip", "identity"],
    {
      preferred: ["br", "gzip"],
    },
  );
  if (!encoding) return response.sendStatus(406);
  if (encoding === "identity") return plain(request, response, next);

  response.type(extname(name));
  response.set("Content-Encoding", encoding);
  return response.sendFile(name + "." + encoding, { ...cache, root });
}
