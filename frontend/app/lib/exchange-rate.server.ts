import { readProviderJson } from "./provider-json.server.ts";

export const currencies = ["USD", "EUR", "GBP", "AED", "SAR"] as const;
export type Currency = (typeof currencies)[number];

type RateTable = {
  lastUpdate: number;
  nextUpdate: number;
  rates: Record<Currency, number>;
};

const hour = 60 * 60_000;

export function createRateLookup(
  fetcher: typeof fetch = fetch,
  now = Date.now,
) {
  let table: RateTable | undefined;
  let retryAt = 0;
  let pending: Promise<void> | undefined;

  return async (currency: Currency) => {
    if ((!table || table.nextUpdate <= now()) && now() >= retryAt) {
      pending ??= (async () => {
        try {
          const response = await fetcher(
            "https://open.er-api.com/v6/latest/PKR",
            {
              headers: { Accept: "application/json" },
              redirect: "error",
              signal: AbortSignal.timeout(4000),
            },
          );
          const body = (await readProviderJson(response)) as {
            result?: unknown;
            base_code?: unknown;
            time_last_update_unix?: number;
            time_next_update_unix?: number;
            rates?: Record<string, unknown>;
          };
          const lastUpdate = Number(body.time_last_update_unix) * 1000;
          const nextUpdate = Number(body.time_next_update_unix) * 1000;
          if (
            body.result !== "success" ||
            body.base_code !== "PKR" ||
            !Number.isFinite(lastUpdate) ||
            !Number.isFinite(nextUpdate) ||
            lastUpdate > now() ||
            nextUpdate <= lastUpdate ||
            nextUpdate - lastUpdate > 48 * hour
          )
            throw new Error("Invalid exchange-rate response");
          const rates = {} as RateTable["rates"];
          for (const code of currencies) {
            const rate = body.rates?.[code];
            if (
              typeof rate !== "number" ||
              !Number.isFinite(rate) ||
              rate <= 0 ||
              rate > 1
            )
              throw new Error("Invalid exchange rate");
            rates[code] = rate;
          }
          if (!table || lastUpdate >= table.lastUpdate)
            table = { lastUpdate, nextUpdate, rates };
        } catch {
          // Keep the last dated table eligible for the bounded fallback below.
        } finally {
          retryAt = now() + hour;
        }
      })().finally(() => {
        pending = undefined;
      });
      await pending;
    }
    if (!table || now() - table.lastUpdate >= 72 * hour) return null;
    return {
      rate: table.rates[currency],
      updatedAt: new Date(table.lastUpdate).toISOString(),
      stale: table.nextUpdate <= now(),
    };
  };
}

export const lookupRate = createRateLookup();
