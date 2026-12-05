import { readProviderJson } from "./provider-json.server.ts";

export const cities = [
  "Islamabad",
  "Lahore",
  "Karachi",
  "Skardu",
  "Gilgit",
  "Murree",
] as const;
export type WeatherCity = (typeof cities)[number];

type Forecast = { date: string; low: number; high: number };
type Weather = {
  area: string;
  temperature: number;
  condition: string;
  forecast: Forecast[];
  fetchedAt: string;
};

const freshMs = 10 * 60_000;
const staleMs = 60 * 60_000;
const retryMs = 60_000;

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object")
    throw new Error("Invalid weather response");
  return value as Record<string, unknown>;
}

function degrees(value: unknown) {
  if (typeof value !== "string" || !/^-?\d{1,2}$/.test(value))
    throw new Error("Invalid temperature");
  return Number(value);
}

export function createWeatherLookup(
  fetcher: typeof fetch = fetch,
  now = Date.now,
) {
  const cache = new Map<
    string,
    { weather?: Weather; retryAt: number; pending?: Promise<Weather | null> }
  >();

  let nextPointRequest = 0;

  return async (city: WeatherCity | `${number},${number}`) => {
    const coordinates = city.includes(",");
    if (!cache.has(city) && cache.size >= 128) {
      const expired = [...cache].find(
        ([, value]) =>
          !value.pending &&
          (!value.weather ||
            now() - Date.parse(value.weather.fetchedAt) >= staleMs),
      );
      const oldest =
        expired?.[0] ?? [...cache].find(([, value]) => !value.pending)?.[0];
      if (oldest !== undefined) cache.delete(oldest);
      else return { weather: null, stale: false };
    }
    const entry = cache.get(city) ?? { retryAt: 0 };
    cache.set(city, entry);
    const age = () =>
      entry.weather ? now() - Date.parse(entry.weather.fetchedAt) : Infinity;
    if (age() < freshMs && entry.weather)
      return { weather: entry.weather, stale: false };

    if (
      !entry.pending &&
      now() >= entry.retryAt &&
      (!coordinates || now() >= nextPointRequest)
    ) {
      if (coordinates) nextPointRequest = now() + 1100;
      entry.pending = (async () => {
        try {
          const url = new URL(
            "https://wttr.in/" +
              encodeURIComponent(coordinates ? city : city + ", Pakistan"),
          );
          url.searchParams.set("format", "j1");
          url.searchParams.set("lang", "en");
          const result = object(
            await readProviderJson(
              await fetcher(url, {
                headers: { Accept: "application/json" },
                redirect: "error",
                signal: AbortSignal.timeout(4000),
              }),
            ),
          );
          const nearest = object(
            Array.isArray(result.nearest_area) ? result.nearest_area[0] : null,
          );
          const country = object(
            Array.isArray(nearest.country) ? nearest.country[0] : null,
          ).value;
          const area = object(
            Array.isArray(nearest.areaName) ? nearest.areaName[0] : null,
          ).value;
          if (
            country !== "Pakistan" ||
            typeof area !== "string" ||
            !area.trim() ||
            area.length > 100
          )
            throw new Error("Invalid weather location");
          const current = object(
            Array.isArray(result.current_condition)
              ? result.current_condition[0]
              : null,
          );
          const condition = object(
            Array.isArray(current.weatherDesc) ? current.weatherDesc[0] : null,
          ).value;
          if (
            typeof condition !== "string" ||
            !condition.trim() ||
            condition.length > 100
          )
            throw new Error("Invalid conditions");
          const forecast = (
            Array.isArray(result.weather) ? result.weather.slice(0, 3) : []
          ).map((item) => {
            const day = object(item);
            if (
              typeof day.date !== "string" ||
              !/^\d{4}-\d{2}-\d{2}$/.test(day.date)
            )
              throw new Error("Invalid forecast date");
            const low = degrees(day.mintempC),
              high = degrees(day.maxtempC);
            if (low > high) throw new Error("Invalid forecast range");
            return { date: day.date, low, high };
          });
          entry.weather = {
            area,
            temperature: degrees(current.temp_C),
            condition,
            forecast,
            fetchedAt: new Date(now()).toISOString(),
          };
          return entry.weather;
        } catch {
          entry.retryAt = now() + retryMs;
          return null;
        }
      })().finally(() => {
        entry.pending = undefined;
      });
    }
    const updated = await entry.pending;
    if (updated) return { weather: updated, stale: false };
    return {
      weather: age() < staleMs ? (entry.weather ?? null) : null,
      stale: age() < staleMs,
    };
  };
}

export const lookupWeather = createWeatherLookup();
