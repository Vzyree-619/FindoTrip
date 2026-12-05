import { readBackendOrigin } from "../../server/config.mjs";
import { readProviderJson } from "./provider-json.server.ts";

type Place = { label: string; point: string };

function insideWeatherBounds(lat: number, lon: number) {
  return lat >= 23 && lat <= 38 && lon >= 60 && lon <= 79;
}

export function pakistanPoint(value: string) {
  if (!/^\d{2}(?:\.\d{1,4})?,\d{2}(?:\.\d{1,4})?$/.test(value)) return null;
  const [lat, lon] = value.split(",").map(Number);
  if (!insideWeatherBounds(lat, lon)) return null;
  return `${lat.toFixed(3)},${lon.toFixed(3)}` as `${number},${number}`;
}

export function createPlaceSearch(
  fetcher: typeof fetch = fetch,
  now = Date.now,
) {
  const cache = new Map<string, { places: Place[]; expiresAt: number }>();
  let nextRequest = 0;
  let busy = false;

  return async (origin: string, query: string) => {
    const key = origin + "|" + query.toLowerCase();
    const cached = cache.get(key);
    if (cached && cached.expiresAt > now()) return cached.places;
    if (busy || now() < nextRequest) throw new Error("Location search is busy");
    nextRequest = now() + 1100;
    busy = true;
    try {
      const url = new URL("/search", readBackendOrigin(origin));
      url.search = new URLSearchParams({
        q: query,
        format: "jsonv2",
        countrycodes: "pk",
        limit: "5",
        addressdetails: "1",
      }).toString();
      const body = await readProviderJson(
        await fetcher(url, {
          headers: {
            Accept: "application/json",
            "User-Agent": "FindoTrip weather search",
          },
          redirect: "error",
          signal: AbortSignal.timeout(4000),
        }),
      );
      if (!Array.isArray(body)) throw new Error("Invalid geocoder response");
      const places: Place[] = [];
      for (const row of body.slice(0, 5)) {
        if (
          row?.address?.country_code !== "pk" ||
          typeof row.display_name !== "string" ||
          row.display_name.length > 300
        )
          continue;
        const lat = Number(row.lat),
          lon = Number(row.lon);
        if (!insideWeatherBounds(lat, lon)) continue;
        const point = pakistanPoint(lat.toFixed(3) + "," + lon.toFixed(3));
        if (point) places.push({ label: row.display_name, point });
      }
      if (cache.size >= 128) {
        const oldest = [...cache].find(([, value]) => value.expiresAt <= now());
        const keyToRemove = oldest?.[0] ?? cache.keys().next().value;
        if (keyToRemove !== undefined) cache.delete(keyToRemove);
      }
      cache.set(key, { places, expiresAt: now() + 24 * 60 * 60_000 });
      return places;
    } finally {
      busy = false;
    }
  };
}

export const searchPlaces = createPlaceSearch();
