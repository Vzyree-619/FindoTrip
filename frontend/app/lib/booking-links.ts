import type { components } from "../api/schema";
// This display hint preserves the originating navigation across documents.
// Rust authorizes every booking read and action independently of it.
export type BookingArea = "admin" | "provider";
export function bookingArea(search: string): BookingArea | undefined {
  const area = new URLSearchParams(search).get("view");
  return area === "provider" || area === "admin" ? area : undefined;
}
export function bookingLink(
  id: string,
  area?: BookingArea,
  page: "" | "voucher" | "payment" = "",
) {
  return (
    "/bookings/" +
    encodeURIComponent(id) +
    (page ? "/" + page : "") +
    (area ? "?view=" + area : "")
  );
}

export const bookingActions: Record<
  components["schemas"]["BookingAction"],
  string
> = {
  submit: "Request booking",
  accept: "Accept booking",
  reject: "Reject request",
  cancel: "Cancel booking",
  complete: "Mark completed",
  no_show: "Record no-show",
  admin_cancel: "Cancel as administrator",
  admin_confirm: "Confirm as administrator",
  report_offline_payment: "Record payment received offline",
};
