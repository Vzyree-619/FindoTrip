import type { LoaderFunctionArgs } from "react-router";
import { createApiClient, ApiResponseError } from "../lib/api-client";
import { readBackendOrigin } from "../../server/config.mjs";

const headers = { "Cache-Control": "private, no-store" };

function utc(value: string) {
  return new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function calendarText(value: string) {
  return (
    value
      .replaceAll("\\", "\\\\")
      .replace(/\r\n|\r|\n/g, "\\n")
      .replace(/[,;]/g, "\\$&")
      // iCalendar text permits printable characters and tabs.
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "")
  );
}

function fold(line: string) {
  let result = "";
  let bytes = 0;
  for (const character of line) {
    const width = Buffer.byteLength(character);
    if (bytes + width > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += character;
    bytes += width;
  }
  return result;
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  try {
    const client = createApiClient({
      origin: readBackendOrigin(process.env.API_INTERNAL_ORIGIN),
      cookie: request.headers.get("Cookie"),
    });
    const booking = (await client.booking(params.id ?? "")).data;
    if (!["confirmed", "completed"].includes(booking.status)) {
      return new Response(
        "Calendar export requires a confirmed or completed booking.",
        {
          status: 409,
          headers,
        },
      );
    }
    const calendar = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//FindoTrip//Booking Calendar//EN",
      "BEGIN:VEVENT",
      "UID:" + calendarText(booking.id) + "@findotrip",
      "DTSTAMP:" + utc(booking.created_at),
      "DTSTART:" + utc(booking.service_start),
      "DTEND:" + utc(booking.service_end),
      "SUMMARY:" + calendarText(booking.title),
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ]
      .map(fold)
      .join("\r\n");
    return new Response(calendar, {
      headers: {
        ...headers,
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="findotrip-booking.ics"',
      },
    });
  } catch (error) {
    return new Response("Calendar export is unavailable.", {
      status: error instanceof ApiResponseError ? error.status : 503,
      headers,
    });
  }
}
