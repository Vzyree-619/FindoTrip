// Keep server and browser output independent of the machine's timezone.
const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});
const time = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Karachi",
});

export function localDay(instant: string) {
  return day.format(new Date(instant));
}

export function localTime(instant: string) {
  return localDay(instant) + ", " + time.format(new Date(instant)) + " PKT";
}

// Preserve older explicit RFC 3339 URLs. A date picker submits a Pakistan day.
export function dayBoundary(input: string) {
  return /^\d{4}-\d\d-\d\d$/.test(input) ? input + "T00:00:00+05:00" : input;
}
export function dateValue(input: string) {
  if (!input || /^\d{4}-\d\d-\d\d$/.test(input)) return input;
  if (!Number.isFinite(Date.parse(input))) return "";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" }).format(
    new Date(input),
  );
}

// Browser datetime-local controls omit the offset. In the travel search they
// represent Pakistan wall time even for a traveler in another timezone.
export function pakistanInstant(input: string) {
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(input)) return input + ":00+05:00";
  if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(input)) return input + "+05:00";
  return input;
}
export function pakistanInput(instant: string) {
  if (!Number.isFinite(Date.parse(instant))) return "";
  const when = new Date(instant);
  const seconds = when.getUTCSeconds();
  return (
    dateValue(instant) +
    "T" +
    time.format(when) +
    (seconds ? ":" + String(seconds).padStart(2, "0") : "")
  );
}
export function tomorrowInPakistan(now = Date.now()) {
  return dateValue(new Date(now + 86400000).toISOString());
}
