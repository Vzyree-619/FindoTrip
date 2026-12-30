import { Link } from "react-router";
import type { components } from "../api/schema";
import { serviceLabel } from "../lib/listing";
import { localDay, localTime } from "../lib/local-time";
import { bookingLink, type BookingArea } from "../lib/booking-links";
import { Arrow } from "./brand";
import { SymbolIcon } from "./symbol";

type Summary = components["schemas"]["BookingSummary"];
export function ServiceMark({ kind }: { kind: string }) {
  return (
    <span className="service-mark" data-service={kind}>
      <SymbolIcon
        name={
          kind === "property" || kind === "vehicle" || kind === "tour"
            ? kind
            : "booking"
        }
        size={21}
      />
    </span>
  );
}
export function BookingRows({
  rows,
  area,
  showTime = false,
}: {
  rows: Summary[];
  area?: BookingArea;
  showTime?: boolean;
}) {
  return (
    <ul className="booking-rows">
      {rows.map((row) => (
        <li key={row.id}>
          <Link to={bookingLink(row.id, area)}>
            <ServiceMark kind={row.kind} />
            <span className="row-title">
              <strong>{row.title}</strong>
              <small>{serviceLabel(row.kind)}</small>
            </span>
            <span className="row-dates">
              <time dateTime={row.service_start}>
                {showTime
                  ? localTime(row.service_start)
                  : localDay(row.service_start)}
              </time>
              {(showTime ||
                localDay(row.service_end) !== localDay(row.service_start)) && (
                <>
                  {showTime ? (
                    <>
                      <span className="sr-only"> to </span>
                      <br />
                    </>
                  ) : (
                    " – "
                  )}
                  <time dateTime={row.service_end}>
                    {showTime
                      ? localTime(row.service_end)
                      : localDay(row.service_end)}
                  </time>
                </>
              )}
            </span>
            <span className="state-label" data-state={row.status}>
              {row.status.replaceAll("_", " ")}
            </span>
            <Arrow />
          </Link>
        </li>
      ))}
    </ul>
  );
}
