import {
  Form,
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { cities, lookupWeather, type WeatherCity } from "../lib/weather.server";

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
  const requested = new URL(request.url).searchParams.get("city");
  if (!requested)
    return data({ cities, city: "", weather: null, stale: false, error: null });
  const city = cities.find((city) => city === requested);
  if (!city)
    return data(
      {
        cities,
        city: "",
        weather: null,
        stale: false,
        error: "Choose a city from the list.",
      },
      { status: 422 },
    );
  const result = await lookupWeather(city);
  return data(
    {
      cities,
      city,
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
  const { cities, city, weather, stale, error } =
    useLoaderData<typeof loader>();
  return (
    <main id="main" className="mx-auto max-w-3xl space-y-6 px-6 py-10">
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
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {weather && (
        <section className="account-card space-y-3">
          <h2 className="text-xl font-semibold">{city}, Pakistan</h2>
          {weather.area !== city && <p>Provider location: {weather.area}</p>}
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
