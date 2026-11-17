import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { currencies, lookupRate } from "../lib/exchange-rate.server";

export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [
  { title: "Currency estimator · FindoTrip" },
  {
    name: "description",
    content: "Estimate the value of Pakistani rupees in another currency.",
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const query = new URL(request.url).searchParams;
  const amount = query.get("amount") ?? "";
  const currency = query.get("currency") ?? "USD";
  const base = { currencies, amount, currency, result: null, error: null };
  if (!query.has("amount")) return data(base);
  const selected = currencies.find((code) => code === currency);
  if (!selected || !/^\d{1,8}(?:\.\d{1,2})?$/.test(amount))
    return data(
      {
        ...base,
        error:
          "Enter a PKR amount up to eight digits and choose a listed currency.",
      },
      { status: 422 },
    );
  const quote = await lookupRate(selected);
  if (!quote)
    return data(
      {
        ...base,
        error: "Exchange rates are temporarily unavailable. Try again later.",
      },
      { status: 503 },
    );
  return data({
    ...base,
    result: {
      converted: new Intl.NumberFormat("en-PK", {
        style: "currency",
        currency: selected,
      }).format(Number(amount) * quote.rate),
      updatedAt: quote.updatedAt,
      stale: quote.stale,
    },
  });
}

const pakistanTime = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  dateStyle: "medium",
  timeStyle: "short",
});

export default function CurrencyEstimator() {
  const { amount, currencies, currency, result, error } =
    useLoaderData<typeof loader>();
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-3xl space-y-6 px-6 py-10"
    >
      <Link className="underline" to="/tips">
        Travel tips
      </Link>
      <h1 className="text-3xl font-semibold">Currency estimator</h1>
      <Form method="get" className="account-card account-form">
        <label className="field">
          Amount in PKR
          <input
            name="amount"
            inputMode="decimal"
            maxLength={11}
            defaultValue={amount}
            required
          />
        </label>
        <label className="field">
          Convert to
          <select name="currency" defaultValue={currency}>
            {currencies.map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </label>
        <button>Estimate</button>
      </Form>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {result && (
        <section
          className="account-card space-y-3"
          aria-label="Currency estimate"
        >
          <p className="text-xl font-semibold">
            Approximately {result.converted}
          </p>
          <p>
            {result.stale ? "Last available rate from" : "Rate updated"}{" "}
            <time dateTime={result.updatedAt}>
              {pakistanTime.format(new Date(result.updatedAt))}
            </time>{" "}
            (Pakistan time).
          </p>
          <p>FindoTrip checkout uses PKR.</p>
          <a className="underline" href="https://www.exchangerate-api.com">
            Rates By Exchange Rate API
          </a>
        </section>
      )}
    </main>
  );
}
