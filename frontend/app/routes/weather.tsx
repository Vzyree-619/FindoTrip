import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { cities, lookupWeather, type WeatherCity } from "../lib/weather.server";

import { pakistanPoint, searchPlaces } from "../lib/geocoding.server";

export const headers = () => ({ "Cache-Control": "no-store" });
export const meta = () => [
  { title: "Travel weather · FindoTrip" },
  {
    name: "description",
    content:
      "Check weather and upcoming temperatures for selected destinations in Pakistan.",
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const params = new URL(request.url).searchParams;
  const origin = process.env.GEOCODER_ORIGIN;
  const query = params.get("q")?.trim().replace(/\s+/g, " ") ?? "";
  const city = cities.find((city) => city === params.get("city"));
  const point = pakistanPoint(params.get("point") ?? "");
  const base = {
    cities,
    city: city ?? "",
    weather: null,
    stale: false,
    error: null,
    searchEnabled: Boolean(origin),
    query,
    places: [] as Awaited<ReturnType<typeof searchPlaces>>,
  };
  if (params.has("q")) {
    if (!origin)
      return data(
        { ...base, error: "Destination search is unavailable." },
        { status: 503 },
      );
    if (
      query.length < 2 ||
      query.length > 80 ||
      !/^[\p{L}\p{M}\p{N} ,.'-]+$/u.test(query)
    )
      return data(
        {
          ...base,
          error: "Enter a destination name between 2 and 80 characters.",
        },
        { status: 422 },
      );
    try {
      return data({ ...base, places: await searchPlaces(origin, query) });
    } catch {
      return data(
        {
          ...base,
          error:
            "Destination search is temporarily unavailable. Try again later.",
        },
        { status: 503 },
      );
    }
  }
  const destination = city ?? (origin ? point : null);
  if (!destination) {
    if (!params.has("city") && !params.has("point")) return data(base);
    return data(
      {
        ...base,
        error: "Choose a city or a destination from the search results.",
      },
      { status: 422 },
    );
  }
  const result = await lookupWeather(destination);
  return data(
    {
      ...base,
      ...result,
      error: result.weather
        ? null
        : "Weather is temporarily unavailable. Try again later.",
    },
    { status: result.weather ? 200 : 503 },
  );
}

const pakistanTime = new Intl.DateTimeFormat("en-PK", {
  timeZone: "Asia/Karachi",
  dateStyle: "medium",
  timeStyle: "short",
});

export default function WeatherPage() {
  const { cities, city, weather, stale, error, query, places, searchEnabled } =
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
      <h1 className="text-3xl font-semibold">Travel weather</h1>
      <Form method="get" className="account-card account-form">
        <label className="field">
          Destination
          <select name="city" key={city} defaultValue={city} required>
            <option value="">Choose a city</option>
            {cities.map((city: WeatherCity) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </label>
        <button>Check weather</button>
      </Form>
      {searchEnabled && (
        <>
          <Form method="get" className="account-card account-form">
            <label className="field">
              Search places in Pakistan
              <input
                name="q"
                defaultValue={query}
                minLength={2}
                maxLength={80}
                required
              />
            </label>
            <button>Search destinations</button>
          </Form>
          {query && !error && (
            <section className="account-card space-y-2">
              <h2 className="font-semibold">Destinations</h2>
              {places.length ? (
                <ul className="space-y-2">
                  {places.map(({ label, point }) => (
                    <li key={label + point}>
                      <Link
                        className="underline"
                        to={"?point=" + encodeURIComponent(point)}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No matching places in Pakistan.</p>
              )}
              <a
                className="underline"
                href="https://www.openstreetmap.org/copyright"
              >
                © OpenStreetMap contributors
              </a>
            </section>
          )}
        </>
      )}
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {weather && (
        <section className="account-card space-y-3">
          <h2 className="text-xl font-semibold">
            {city || weather.area}, Pakistan
          </h2>
          {city && weather.area !== city && (
            <p>Provider location: {weather.area}</p>
          )}
          <p>
            {weather.temperature} °C · {weather.condition}
          </p>
          {weather.forecast.length > 0 && (
            <ul className="space-y-2">
              {weather.forecast.map((day) => (
                <li key={day.date}>
                  <time dateTime={day.date}>{day.date}</time> · Low {day.low}{" "}
                  °C, high {day.high} °C
                </li>
              ))}
            </ul>
          )}
          <p>
            {stale ? "Last available reading" : "Retrieved"}{" "}
            <time dateTime={weather.fetchedAt}>
              {pakistanTime.format(new Date(weather.fetchedAt))}
            </time>{" "}
            (Pakistan time).
          </p>
          <a href="https://wttr.in" className="underline">
            Weather source: wttr.in
          </a>
        </section>
      )}
    </main>
  );
}
