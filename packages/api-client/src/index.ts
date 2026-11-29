import type { components } from "./schema.d.ts";

type Health = components["schemas"]["HealthResponse"];
type Ready = components["schemas"]["ReadyResponse"];
type Version = components["schemas"]["VersionResponse"];
type Fetch = typeof globalThis.fetch;

export class ApiUnavailableError extends Error {
  constructor() {
    super("The backend is unavailable. Please try again.");
  }
}

export class ApiResponseError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string | null;
  constructor(status: number, code: string, requestId: string | null) {
    super("The backend could not complete this request.");
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function envelope(
  value: unknown,
): value is { data: Record<string, unknown>; request_id: string } {
  return (
    object(value) && object(value.data) && typeof value.request_id === "string"
  );
}
function isHealth(value: unknown): value is Health {
  return (
    envelope(value) &&
    value.data.status === "ok" &&
    typeof value.data.service === "string" &&
    typeof value.data.version === "string"
  );
}
function isReady(value: unknown): value is Ready {
  return (
    envelope(value) &&
    value.data.status === "ready" &&
    value.data.database === "up" &&
    typeof value.data.schema_version === "string"
  );
}
function isVersion(value: unknown): value is Version {
  return (
    envelope(value) &&
    ["service", "version", "api_version", "contract_version"].every(
      (key) => typeof value.data[key] === "string",
    )
  );
}

type Schemas = components["schemas"];
function isMessage(value: unknown): value is Schemas["MessageResponse"] {
  return envelope(value) && typeof value.data.message === "string";
}
function isMe(value: unknown): value is Schemas["MeResponse"] {
  return (
    envelope(value) &&
    ["id", "email", "display_name"].every(
      (key) => typeof value.data[key] === "string",
    ) &&
    typeof value.data.email_verified === "boolean" &&
    typeof value.data.is_admin === "boolean" &&
    Array.isArray(value.data.capabilities) &&
    value.data.capabilities.every((v) => typeof v === "string") &&
    object(value.data.preferences) &&
    typeof value.data.preferences.language === "string" &&
    typeof value.data.preferences.marketing === "boolean"
  );
}
function isTokens(value: unknown): value is Schemas["TokensResponse"] {
  return (
    envelope(value) &&
    ["access_token", "refresh_token", "session_id"].every(
      (key) => typeof value.data[key] === "string",
    ) &&
    value.data.token_type === "Bearer" &&
    typeof value.data.expires_in === "number"
  );
}
function list(
  value: unknown,
): value is { data: Record<string, unknown>[]; request_id: string } {
  return (
    object(value) &&
    typeof value.request_id === "string" &&
    Array.isArray(value.data) &&
    value.data.every(object)
  );
}
function isSessions(value: unknown): value is Schemas["SessionsResponse"] {
  return (
    list(value) &&
    value.data.every(
      (v) =>
        ["id", "kind", "device_name", "expires_at", "created_at"].every(
          (key) => typeof v[key] === "string",
        ) && typeof v.current === "boolean",
    )
  );
}
function isEnrollments(
  value: unknown,
): value is Schemas["EnrollmentsResponse"] {
  return (
    list(value) &&
    value.data.every(
      (v) =>
        [
          "id",
          "user_id",
          "capability",
          "status",
          "legal_name",
          "business_name",
          "phone",
          "address",
          "updated_at",
        ].every((key) => typeof v[key] === "string") &&
        Array.isArray(v.history) &&
        v.history.every(
          (h) =>
            object(h) &&
            ["action", "reason", "at"].every(
              (key) => typeof h[key] === "string",
            ),
        ),
    )
  );
}

function isListing(value: unknown): value is Schemas["ListingResponse"] {
  return envelope(value) && listingData(value.data);
}
function listingData(v: Record<string, unknown>) {
  return (
    [
      "id",
      "owner_id",
      "kind",
      "title",
      "description",
      "city",
      "country",
      "currency",
      "rate_minor",
      "status",
    ].every((k) => typeof v[k] === "string") &&
    typeof v.revision === "number" &&
    typeof v.published === "boolean" &&
    typeof v.featured === "boolean" &&
    Array.isArray(v.amenities) &&
    Array.isArray(v.media_ids) &&
    Array.isArray(v.history) &&
    (v.property === null || object(v.property)) &&
    (v.vehicle === null || object(v.vehicle)) &&
    (v.tour === null || object(v.tour))
  );
}
function isListings(value: unknown): value is Schemas["ListingsResponse"] {
  return (
    envelope(value) &&
    Array.isArray(value.data.items) &&
    value.data.items.every((v) => object(v) && listingData(v)) &&
    ["total", "page", "per_page"].every(
      (k) => typeof value.data[k] === "number",
    ) &&
    typeof value.data.has_more === "boolean"
  );
}
function mediaData(v: Record<string, unknown>) {
  return (
    ["id", "purpose", "content_type", "status"].every(
      (k) => typeof v[k] === "string",
    ) && typeof v.size === "number"
  );
}
function isMedia(value: unknown): value is Schemas["MediaResponse"] {
  return envelope(value) && mediaData(value.data);
}
function isMediaList(value: unknown): value is Schemas["MediaListResponse"] {
  return list(value) && value.data.every(mediaData);
}
function isProvider(value: unknown): value is Schemas["ProviderResponse"] {
  return (
    envelope(value) &&
    typeof value.data.id === "string" &&
    typeof value.data.display_name === "string" &&
    Array.isArray(value.data.capabilities) &&
    value.data.capabilities.every((v) => typeof v === "string")
  );
}

function availabilityData(v: Record<string, unknown>) {
  return (
    [
      "listing_id",
      "state",
      "resource_id",
      "start",
      "end",
      "timezone",
      "currency",
    ].every((k) => typeof v[k] === "string") &&
    typeof v.listing_revision === "number" &&
    typeof v.quantity === "number" &&
    typeof v.configuration_version === "number" &&
    typeof v.available_units === "number" &&
    Array.isArray(v.lines) &&
    (v.total_minor === null || typeof v.total_minor === "string")
  );
}
function isAvailability(v: unknown): v is Schemas["AvailabilityResponse"] {
  return envelope(v) && availabilityData(v.data);
}
function isCalendar(v: unknown): v is Schemas["CalendarResponse"] {
  return list(v) && v.data.every(availabilityData);
}
function isInventory(v: unknown): v is Schemas["ConfigResponse"] {
  return (
    envelope(v) &&
    typeof v.data.version === "number" &&
    object(v.data.listing) &&
    listingData(v.data.listing) &&
    (v.data.configuration === null || object(v.data.configuration))
  );
}
function isQuote(v: unknown): v is Schemas["QuoteResponse"] {
  return (
    envelope(v) &&
    typeof v.data.id === "string" &&
    typeof v.data.expires_at === "string" &&
    typeof v.data.configuration_version === "number" &&
    typeof v.data.current_configuration_version === "number" &&
    typeof v.data.configuration_changed === "boolean" &&
    object(v.data.snapshot) &&
    availabilityData(v.data.snapshot)
  );
}
function isBooking(v: unknown): v is Schemas["BookingResponse"] {
  return (
    envelope(v) &&
    typeof v.data.id === "string" &&
    typeof v.data.title === "string" &&
    typeof v.data.status === "string" &&
    typeof v.data.payment_state === "string" &&
    typeof v.data.hold_expires_at === "string" &&
    object(v.data.details) &&
    object(v.data.policy) &&
    Array.isArray(v.data.actions) &&
    Array.isArray(v.data.history) &&
    object(v.data.snapshot) &&
    availabilityData(v.data.snapshot)
  );
}
function isBookings(v: unknown): v is Schemas["BookingsResponse"] {
  return (
    list(v) &&
    v.data.every((row) =>
      ["id", "title", "kind", "status", "service_start", "service_end"].every(
        (key) => typeof row[key] === "string",
      ),
    )
  );
}
function isBookingNotifications(
  v: unknown,
): v is Schemas["NotificationResponse"] {
  return (
    list(v) &&
    v.data.every((row) =>
      ["booking_id", "status", "created_at"].every(
        (key) => typeof row[key] === "string",
      ),
    )
  );
}
function isPayment(v: unknown): v is Schemas["PaymentResponse"] {
  return (
    envelope(v) &&
    typeof v.data.card_available === "boolean" &&
    typeof v.data.may_pay === "boolean" &&
    typeof v.data.admin === "boolean" &&
    Array.isArray(v.data.refunds) &&
    (v.data.payment === null || object(v.data.payment))
  );
}
function isStatement(v: unknown): v is Schemas["StatementResponse"] {
  return (
    envelope(v) &&
    typeof v.data.available_minor === "string" &&
    typeof v.data.reserved_minor === "string" &&
    Array.isArray(v.data.transfers) &&
    Array.isArray(v.data.payouts) &&
    Array.isArray(v.data.disputes)
  );
}
function isWorkspace(v: unknown): v is Schemas["WorkspaceResponse"] {
  return (
    envelope(v) &&
    [
      "favorites",
      "written",
      "received",
      "flagged",
      "invitations",
      "eligible",
    ].every((key) => Array.isArray(v.data[key])) &&
    typeof v.data.deletion_requested === "boolean" &&
    typeof v.data.admin === "boolean"
  );
}
function reviewData(v: Record<string, unknown>) {
  return (
    typeof v.id === "string" &&
    (v.booking_id === null || typeof v.booking_id === "string") &&
    typeof v.listing_id === "string" &&
    typeof v.author === "string" &&
    typeof v.body === "string" &&
    Array.isArray(v.photo_ids)
  );
}
function isReview(v: unknown): v is Schemas["ReviewResponse"] {
  return envelope(v) && reviewData(v.data);
}
function isReviewList(v: unknown): v is Schemas["ReviewList"] {
  return list(v) && v.data.every(reviewData);
}
function isPrivacyExport(v: unknown): v is {
  account: Record<string, unknown>;
  bookings: unknown[];
  favorites: unknown[];
  reviews: unknown[];
  payment_records: unknown[];
} {
  return (
    object(v) &&
    object(v.account) &&
    Array.isArray(v.bookings) &&
    Array.isArray(v.favorites) &&
    Array.isArray(v.reviews) &&
    Array.isArray(v.payment_records)
  );
}
function isConversations(v: unknown): v is Schemas["ConversationsResponse"] {
  return (
    list(v) &&
    v.data.every(
      (row) =>
        typeof row.id === "string" &&
        typeof row.title === "string" &&
        typeof row.unread === "number" &&
        typeof row.archived === "boolean",
    )
  );
}
function chatMessage(v: Record<string, unknown>) {
  return (
    typeof v.id === "string" &&
    typeof v.mine === "boolean" &&
    (v.body === null || typeof v.body === "string") &&
    typeof v.created_at === "string"
  );
}
function isMessages(v: unknown): v is Schemas["MessagesResponse"] {
  return (
    object(v) &&
    typeof v.messaging_blocked === "boolean" &&
    list(v) &&
    v.data.every(chatMessage)
  );
}
function isChatCommand(v: unknown): v is Schemas["MessageResponse"] {
  return (
    object(v) &&
    typeof v.request_id === "string" &&
    (v.data === null || (object(v.data) && chatMessage(v.data)))
  );
}
function isPresence(v: unknown): v is Schemas["PresenceResponse"] {
  return (
    envelope(v) &&
    typeof v.data.online === "boolean" &&
    typeof v.data.typing === "boolean"
  );
}
function visitorThread(v: Record<string, unknown>) {
  return (
    typeof v.id === "string" &&
    typeof v.expires_at === "string" &&
    Array.isArray(v.messages)
  );
}
function isVisitorInbox(v: unknown): v is Schemas["VisitorInbox"] {
  return list(v) && v.data.every(visitorThread);
}
function isVisitorThread(v: unknown): v is Schemas["VisitorResponse"] {
  return envelope(v) && visitorThread(v.data);
}
function ticketSummary(v: Record<string, unknown>) {
  return ["id", "subject", "category", "priority", "state", "updated_at"].every(
    (k) => typeof v[k] === "string",
  );
}
function ticketData(v: Record<string, unknown>) {
  return (
    object(v.ticket) && ticketSummary(v.ticket) && Array.isArray(v.messages)
  );
}
function isTicketList(v: unknown): v is Schemas["TicketSummaries"] {
  return list(v) && v.data.every(ticketSummary);
}
function isTicket(v: unknown): v is Schemas["TicketResponse"] {
  return envelope(v) && ticketData(v.data);
}
function isStaffTicket(v: unknown): v is Schemas["StaffTicketResponse"] {
  return (
    envelope(v) &&
    object(v.data.detail) &&
    ticketData(v.data.detail) &&
    Array.isArray(v.data.notes) &&
    Array.isArray(v.data.events)
  );
}
function isTemplates(v: unknown): v is Schemas["TemplatesResponse"] {
  return (
    list(v) &&
    v.data.every(
      (t) =>
        typeof t.id === "string" &&
        typeof t.name === "string" &&
        typeof t.body === "string" &&
        typeof t.active === "boolean",
    )
  );
}
function isAnnouncementInbox(v: unknown): v is Schemas["InboxResponse"] {
  return (
    envelope(v) &&
    typeof v.data.opted_in === "boolean" &&
    typeof v.data.unread === "number" &&
    Array.isArray(v.data.items) &&
    v.data.items.every(
      (row) =>
        object(row) &&
        ["id", "subject", "body", "delivered_at"].every(
          (k) => typeof row[k] === "string",
        ),
    )
  );
}
function broadcastData(v: Record<string, unknown>) {
  return (
    ["id", "subject", "body", "status", "audience", "scheduled_at"].every(
      (k) => typeof v[k] === "string",
    ) &&
    typeof v.recipients === "number" &&
    typeof v.reads === "number"
  );
}
function isBroadcast(v: unknown): v is Schemas["BroadcastResponse"] {
  return envelope(v) && broadcastData(v.data);
}
function isBroadcasts(v: unknown): v is Schemas["BroadcastsResponse"] {
  return list(v) && v.data.every(broadcastData);
}
function accountData(v: Record<string, unknown>) {
  return (
    ["id", "display_name", "email", "status", "created_at"].every(
      (k) => typeof v[k] === "string",
    ) &&
    typeof v.is_admin === "boolean" &&
    typeof v.email_verified === "boolean"
  );
}
function isAdminAccounts(v: unknown): v is Schemas["AdminAccountsResponse"] {
  return list(v) && v.data.every(accountData);
}
function isAdminAccount(v: unknown): v is Schemas["AdminAccountResponse"] {
  return (
    envelope(v) &&
    object(v.data.account) &&
    accountData(v.data.account) &&
    typeof v.data.caller_id === "string" &&
    Array.isArray(v.data.audit) &&
    Array.isArray(v.data.enrollments)
  );
}
function isAdminBookings(v: unknown): v is Schemas["AdminBookingsResponse"] {
  return (
    list(v) &&
    v.data.every((b) =>
      ["id", "title", "kind", "status", "service_start", "service_end"].every(
        (k) => typeof b[k] === "string",
      ),
    )
  );
}
function isAdminAudit(v: unknown): v is Schemas["AuditResponse"] {
  return (
    envelope(v) &&
    (v.data.next_before == null || typeof v.data.next_before === "string") &&
    Array.isArray(v.data.events) &&
    v.data.events.every(
      (event) =>
        object(event) &&
        ["id", "subject_id", "action", "category", "created_at"].every(
          (key) => typeof event[key] === "string",
        ) &&
        (event.actor_id == null || typeof event.actor_id === "string"),
    )
  );
}
function isDiagnostic(v: unknown): v is Schemas["DiagnosticResponse"] {
  return (
    envelope(v) &&
    typeof v.data.request_id === "string" &&
    typeof v.data.method === "string" &&
    (v.data.route == null || typeof v.data.route === "string") &&
    Number.isInteger(v.data.status) &&
    Number.isInteger(v.data.elapsed_ms) &&
    typeof v.data.observed_at === "string"
  );
}
function isAdminOperations(v: unknown): v is Schemas["OperationsResponse"] {
  return (
    envelope(v) &&
    typeof v.data.as_of === "string" &&
    Number.isInteger(v.data.booking_notifications_due) &&
    Array.isArray(v.data.jobs) &&
    v.data.jobs.every(
      (job) =>
        object(job) &&
        typeof job.job === "string" &&
        (job.outcome == null ||
          ["ok", "error", "timeout"].includes(String(job.outcome))) &&
        (job.last_finished_at == null ||
          typeof job.last_finished_at === "string") &&
        (job.last_succeeded_at == null ||
          typeof job.last_succeeded_at === "string") &&
        typeof job.stale === "boolean",
    )
  );
}
function isAdminReport(v: unknown): v is Schemas["ReportResponse"] {
  if (!envelope(v)) return false;
  const d = v.data;
  const minor = (value: unknown) =>
    typeof value === "string" && /^-?\d+$/.test(value);
  return (
    ["from", "to", "as_of", "currency"].every(
      (key) => typeof d[key] === "string",
    ) &&
    minor(d.gross_confirmed_minor) &&
    Array.isArray(d.payments) &&
    d.payments.every(
      (row) =>
        object(row) &&
        typeof row.method === "string" &&
        minor(row.collected_minor) &&
        minor(row.refunded_minor) &&
        minor(row.net_minor) &&
        Number.isInteger(row.undated_refunds),
    ) &&
    object(d.bookings) &&
    ["holds_created", "submitted", "confirmed", "cancelled"].every((key) =>
      Number.isInteger((d.bookings as Record<string, unknown>)[key]),
    ) &&
    object(d.provider_response) &&
    Number.isInteger(d.provider_response.submitted) &&
    Number.isInteger(d.provider_response.responded) &&
    (d.provider_response.mean_response_seconds == null ||
      Number.isInteger(d.provider_response.mean_response_seconds)) &&
    object(d.utilization) &&
    [
      "room_nights_capacity",
      "room_nights_booked",
      "shared_seats_capacity",
      "shared_seats_booked",
    ].every((key) =>
      Number.isInteger((d.utilization as Record<string, unknown>)[key]),
    ) &&
    object(d.support) &&
    Number.isInteger(d.support.opened) &&
    Number.isInteger(d.support.replied) &&
    Number.isInteger(d.support.reply_target_hours) &&
    Number.isInteger(d.support.within_target) &&
    Number.isInteger(d.support.missed_target) &&
    Number.isInteger(d.support.awaiting_deadline) &&
    (d.support.mean_first_reply_seconds == null ||
      Number.isInteger(d.support.mean_first_reply_seconds))
  );
}
function isPlatformSettings(
  v: unknown,
): v is Schemas["PlatformSettingsResponse"] {
  return (
    envelope(v) &&
    typeof v.data.booking_holds_paused === "boolean" &&
    Number.isInteger(v.data.revision) &&
    Array.isArray(v.data.history) &&
    v.data.history.every(
      (event) =>
        object(event) &&
        (event.actor_id === null ||
          event.actor_id === undefined ||
          typeof event.actor_id === "string") &&
        typeof event.action === "string" &&
        typeof event.reason === "string" &&
        typeof event.created_at === "string",
    )
  );
}
function isResources(v: unknown): v is Schemas["OptionsResponse"] {
  return (
    envelope(v) &&
    typeof v.data.timezone === "string" &&
    typeof v.data.version === "number" &&
    Array.isArray(v.data.resources) &&
    v.data.resources.every(
      (r) =>
        object(r) &&
        ["id", "kind", "label"].every((k) => typeof r[k] === "string"),
    )
  );
}
function isAvailableSearch(v: unknown): v is Schemas["SearchResponse"] {
  return (
    list(v) &&
    v.data.every(
      (r) =>
        typeof r.listing_id === "string" &&
        object(r.availability) &&
        availabilityData(r.availability),
    )
  );
}
export function createApiClient(options: {
  origin: string;
  cookie?: string | null;
  /** Native clients keep short-lived access tokens in memory; refresh belongs to the auth layer. */
  accessToken?: () => string | null;
  csrfToken?: () => string | null;
  fetch?: Fetch;
  timeoutMs?: number;
}) {
  const transport = options.fetch ?? globalThis.fetch;
  if (options.cookie && options.accessToken) {
    throw new Error(
      "Select one authentication transport: cookie or bearer token",
    );
  }
  const origin = new URL(options.origin);
  if (
    !["http:", "https:"].includes(origin.protocol) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("API origin must be a fixed HTTP(S) origin");
  }
  async function request<T>(
    path: string,
    validate: (value: unknown) => value is T,
    method = "GET",
    input?: unknown,
    raw?: Uint8Array,
  ): Promise<T> {
    // AbortSignal.timeout is unavailable in some native runtimes. AbortController
    // and timers work with standard browser, Node, and React Native fetch adapters.
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? 4000,
    );
    try {
      let response: Response;
      try {
        const token = options.accessToken?.();
        response = await transport(new URL(path, origin).toString(), {
          method,
          ...(raw
            ? { body: raw as BodyInit }
            : input !== undefined
              ? { body: JSON.stringify(input) }
              : {}),
          headers: {
            ...(raw
              ? { "Content-Type": "application/octet-stream" }
              : input !== undefined
                ? { "Content-Type": "application/json" }
                : {}),
            ...(options.csrfToken?.()
              ? { "X-CSRF-Token": options.csrfToken()! }
              : {}),
            Accept: "application/json",
            ...(options.cookie ? { Cookie: options.cookie } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: options.accessToken ? "omit" : "same-origin",
          redirect: "error",
          cache: "no-store",
          signal: controller.signal,
        });
      } catch {
        throw new ApiUnavailableError();
      }
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        if (controller.signal.aborted) throw new ApiUnavailableError();
        throw new ApiResponseError(
          response.status,
          "INVALID_RESPONSE",
          response.headers.get("x-request-id"),
        );
      }
      if (!response.ok) {
        const detail = object(body) && object(body.error) ? body.error : null;
        const code =
          typeof detail?.code === "string" && /^[A-Z_]{1,60}$/.test(detail.code)
            ? detail.code
            : "HTTP_ERROR";
        throw new ApiResponseError(
          response.status,
          code,
          typeof detail?.request_id === "string" ? detail.request_id : null,
        );
      }
      if (!validate(body))
        throw new ApiResponseError(
          response.status,
          "INVALID_RESPONSE",
          response.headers.get("x-request-id"),
        );
      return body;
    } finally {
      clearTimeout(timeout);
    }
  }
  return {
    inventoryConfig: (id: string) =>
      request(
        `/api/v1/provider/listings/${encodeURIComponent(id)}/inventory`,
        isInventory,
      ),
    configureInventory: (id: string, input: Schemas["ConfigInput"]) =>
      request(
        `/api/v1/provider/listings/${encodeURIComponent(id)}/inventory`,
        isInventory,
        "PUT",
        input,
      ),
    inventoryResources: (id: string) =>
      request(
        `/api/v1/listings/${encodeURIComponent(id)}/resources`,
        isResources,
      ),
    availability: (id: string, input: Schemas["AvailabilityInput"]) =>
      request(
        `/api/v1/listings/${encodeURIComponent(id)}/availability`,
        isAvailability,
        "POST",
        input,
      ),
    providerCalendar: (id: string, query: string) =>
      request(
        `/api/v1/provider/listings/${encodeURIComponent(id)}/calendar?${query}`,
        isCalendar,
      ),
    calendar: (id: string, query: string) =>
      request(
        `/api/v1/listings/${encodeURIComponent(id)}/calendar?${query}`,
        isCalendar,
      ),
    alternatives: (id: string, input: Schemas["AvailabilityInput"]) =>
      request(
        `/api/v1/listings/${encodeURIComponent(id)}/alternatives`,
        isCalendar,
        "POST",
        input,
      ),
    createQuote: (id: string, input: Schemas["AvailabilityInput"]) =>
      request(
        `/api/v1/listings/${encodeURIComponent(id)}/quotes`,
        isQuote,
        "POST",
        input,
      ),
    quote: (id: string) =>
      request(`/api/v1/quotes/${encodeURIComponent(id)}`, isQuote),
    createHold: (input: Schemas["HoldInput"]) =>
      request("/api/v1/bookings", isBooking, "POST", input),
    booking: (id: string) =>
      request(`/api/v1/bookings/${encodeURIComponent(id)}`, isBooking),
    bookings: (query = "") =>
      request(`/api/v1/bookings${query ? `?${query}` : ""}`, isBookings),
    changeBooking: (id: string, input: Schemas["ActionInput"]) =>
      request(
        `/api/v1/bookings/${encodeURIComponent(id)}/actions`,
        isBooking,
        "POST",
        input,
      ),
    bookingNotifications: () =>
      request("/api/v1/booking-notifications", isBookingNotifications),
    payment: (id: string) =>
      request(`/api/v1/bookings/${encodeURIComponent(id)}/payment`, isPayment),
    startCardCheckout: (id: string) =>
      request(
        `/api/v1/bookings/${encodeURIComponent(id)}/payment/stripe`,
        isPayment,
        "POST",
      ),
    submitOfflinePayment: (id: string, input: Schemas["EvidenceInput"]) =>
      request(
        `/api/v1/bookings/${encodeURIComponent(id)}/payment/offline`,
        isPayment,
        "POST",
        input,
      ),
    requestRefund: (id: string, input: Schemas["RefundInput"]) =>
      request(
        `/api/v1/bookings/${encodeURIComponent(id)}/payment/refunds`,
        isPayment,
        "POST",
        input,
      ),
    finance: () => request("/api/v1/finance", isStatement),
    financeAction: (input: Schemas["FinanceInput"]) =>
      request("/api/v1/finance", isStatement, "POST", input),
    workspace: () => request("/api/v1/me/workspace", isWorkspace),
    saveSettings: (input: Schemas["SettingsInput"]) =>
      request("/api/v1/me/settings", isMe, "PUT", input),
    setFavorite: (id: string, saved: boolean) =>
      request(
        `/api/v1/me/favorites/${encodeURIComponent(id)}`,
        isMessage,
        "PUT",
        { saved },
      ),
    reviews: (id: string) =>
      request(
        `/api/v1/catalog/${encodeURIComponent(id)}/reviews`,
        isReviewList,
      ),
    review: (id: string, input: Schemas["ReviewCommand"]) =>
      request(
        `/api/v1/booking-reviews/${encodeURIComponent(id)}`,
        isReview,
        "POST",
        input,
      ),
    requestDeletion: (password: string) =>
      request("/api/v1/me/privacy/deletion", isMessage, "POST", { password }),
    exportPrivacy: (password: string) =>
      request("/api/v1/me/privacy/export", isPrivacyExport, "POST", {
        password,
      }),
    openConversation: (bookingId: string) =>
      request(
        `/api/v1/booking-conversations/${encodeURIComponent(bookingId)}`,
        isMessage,
        "POST",
      ),
    conversations: (before?: string) =>
      request(
        `/api/v1/conversations${before ? `?before=${encodeURIComponent(before)}` : ""}`,
        isConversations,
      ),
    messages: (id: string, query = "") =>
      request(
        `/api/v1/conversations/${encodeURIComponent(id)}${query ? `?${query}` : ""}`,
        isMessages,
      ),
    chatCommand: (id: string, input: Schemas["Command"]) =>
      request(
        `/api/v1/conversations/${encodeURIComponent(id)}`,
        isChatCommand,
        "POST",
        input,
      ),
    chatPresence: (id: string) =>
      request(
        `/api/v1/conversations/${encodeURIComponent(id)}/presence`,
        isPresence,
      ),
    updateChatPresence: (id: string, typing: boolean) =>
      request(
        `/api/v1/conversations/${encodeURIComponent(id)}/presence`,
        isMessage,
        "POST",
        { typing },
      ),
    visitorInbox: () => request("/api/v1/staff/visitor-inbox", isVisitorInbox),
    visitorThread: (id: string) =>
      request(
        `/api/v1/staff/visitor-inbox/${encodeURIComponent(id)}`,
        isVisitorThread,
      ),
    replyToVisitor: (id: string, body: string) =>
      request(
        `/api/v1/staff/visitor-inbox/${encodeURIComponent(id)}`,
        isVisitorThread,
        "POST",
        { body },
      ),
    tickets: (query = "") =>
      request(`/api/v1/tickets${query ? `?${query}` : ""}`, isTicketList),
    openTicket: (input: Schemas["TicketInput"]) =>
      request("/api/v1/tickets", isTicket, "POST", input),
    ticket: (id: string) =>
      request(`/api/v1/tickets/${encodeURIComponent(id)}`, isTicket),
    changeTicket: (id: string, input: Schemas["TicketCommand"]) =>
      request(
        `/api/v1/tickets/${encodeURIComponent(id)}`,
        isTicket,
        "POST",
        input,
      ),
    staffTickets: (query = "") =>
      request(`/api/v1/staff/tickets${query ? `?${query}` : ""}`, isTicketList),
    staffTicket: (id: string) =>
      request(`/api/v1/staff/tickets/${encodeURIComponent(id)}`, isStaffTicket),
    staffChangeTicket: (id: string, input: Schemas["TicketCommand"]) =>
      request(
        `/api/v1/staff/tickets/${encodeURIComponent(id)}`,
        isStaffTicket,
        "POST",
        input,
      ),
    addTicketNote: (id: string, body: string) =>
      request(
        `/api/v1/staff/tickets/${encodeURIComponent(id)}/notes`,
        isStaffTicket,
        "POST",
        { body },
      ),
    supportTemplates: () =>
      request("/api/v1/staff/support-templates", isTemplates),
    saveSupportTemplate: (input: Schemas["TemplateInput"]) =>
      request("/api/v1/staff/support-templates", isTemplates, "POST", input),
    announcements: (before?: string) =>
      request(
        `/api/v1/me/announcements${before ? `?before=${encodeURIComponent(before)}` : ""}`,
        isAnnouncementInbox,
      ),
    announcementPreference: (opted_in: boolean) =>
      request("/api/v1/me/announcements/preference", isMessage, "POST", {
        opted_in,
      }),
    readAnnouncement: (id: string) =>
      request(
        `/api/v1/me/announcements/${encodeURIComponent(id)}/read`,
        isMessage,
        "POST",
      ),
    staffBroadcasts: () => request("/api/v1/staff/broadcasts", isBroadcasts),
    scheduleBroadcast: (input: Schemas["BroadcastInput"]) =>
      request("/api/v1/staff/broadcasts", isBroadcast, "POST", input),
    cancelBroadcast: (id: string) =>
      request(
        `/api/v1/staff/broadcasts/${encodeURIComponent(id)}/cancel`,
        isBroadcast,
        "POST",
      ),
    adminAccounts: (query = "") =>
      request(
        `/api/v1/admin/accounts${query ? `?${query}` : ""}`,
        isAdminAccounts,
      ),
    adminAccount: (id: string) =>
      request(
        `/api/v1/admin/accounts/${encodeURIComponent(id)}`,
        isAdminAccount,
      ),
    changeAdminAccount: (id: string, input: Schemas["AccountCommand"]) =>
      request(
        `/api/v1/admin/accounts/${encodeURIComponent(id)}`,
        isAdminAccount,
        "POST",
        input,
      ),
    adminBookings: (query = "") =>
      request(
        `/api/v1/admin/bookings${query ? `?${query}` : ""}`,
        isAdminBookings,
      ),
    adminAudit: (query = "") =>
      request(`/api/v1/admin/audit${query ? `?${query}` : ""}`, isAdminAudit),
    adminRequestDiagnostic: (id: string) =>
      request(`/api/v1/admin/requests/${encodeURIComponent(id)}`, isDiagnostic),
    adminOperations: () =>
      request("/api/v1/admin/operations", isAdminOperations),
    adminReport: (from: string, to: string, replyTargetHours = 24) =>
      request(
        `/api/v1/admin/reports?${new URLSearchParams({ from, to, reply_target_hours: String(replyTargetHours) })}`,
        isAdminReport,
      ),
    platformSettings: () =>
      request("/api/v1/admin/settings", isPlatformSettings),
    changePlatformSettings: (input: Schemas["PlatformSettingsInput"]) =>
      request("/api/v1/admin/settings", isPlatformSettings, "POST", input),
    searchAvailability: (input: Schemas["SearchInput"]) =>
      request("/api/v1/catalog/availability", isAvailableSearch, "POST", input),
    catalog: (query: string = "") =>
      request(`/api/v1/catalog${query ? `?${query}` : ""}`, isListings),
    listing: (id: string) =>
      request(`/api/v1/catalog/${encodeURIComponent(id)}`, isListing),
    provider: (id: string) =>
      request(`/api/v1/providers/${encodeURIComponent(id)}`, isProvider),
    ownedListings: (query: string = "") =>
      request(
        `/api/v1/provider/listings${query ? `?${query}` : ""}`,
        isListings,
      ),
    ownedListing: (id: string) =>
      request(`/api/v1/provider/listings/${encodeURIComponent(id)}`, isListing),
    createListing: (input: Schemas["ListingInput"]) =>
      request("/api/v1/provider/listings", isListing, "POST", input),
    updateListing: (id: string, input: Schemas["ListingInput"]) =>
      request(
        `/api/v1/provider/listings/${encodeURIComponent(id)}`,
        isListing,
        "PUT",
        input,
      ),
    listingAction: (id: string, input: Schemas["ListingAction"]) =>
      request(
        `/api/v1/provider/listings/${encodeURIComponent(id)}/actions`,
        isListing,
        "POST",
        input,
      ),
    adminListings: (query: string = "") =>
      request(`/api/v1/admin/listings${query ? `?${query}` : ""}`, isListings),
    reviewListing: (id: string, input: Schemas["ListingAction"]) =>
      request(
        `/api/v1/admin/listings/${encodeURIComponent(id)}/actions`,
        isListing,
        "POST",
        input,
      ),
    media: () => request("/api/v1/media/uploads", isMediaList),
    initiateUpload: (input: Schemas["UploadInput"]) =>
      request("/api/v1/media/uploads", isMedia, "POST", input),
    uploadBytes: (id: string, bytes: Uint8Array) =>
      request(
        `/api/v1/media/${encodeURIComponent(id)}/content`,
        isMedia,
        "PUT",
        undefined,
        bytes,
      ),
    completeUpload: (id: string) =>
      request(
        `/api/v1/media/${encodeURIComponent(id)}/complete`,
        isMedia,
        "POST",
      ),
    register: (input: components["schemas"]["RegisterInput"]) =>
      request("/api/v1/auth/register", isMessage, "POST", input),
    mobileLogin: (input: components["schemas"]["LoginInput"]) =>
      request("/api/v1/auth/mobile/login", isTokens, "POST", input),
    mobileRefresh: (token: string) =>
      request("/api/v1/auth/mobile/refresh", isTokens, "POST", { token }),
    logout: () => request("/api/v1/auth/logout", isMessage, "POST"),
    me: () => request("/api/v1/me", isMe),
    forgotPassword: (email: string) =>
      request("/api/v1/auth/password/forgot", isMessage, "POST", { email }),
    resetPassword: (token: string, password: string) =>
      request("/api/v1/auth/password/reset", isMessage, "POST", {
        token,
        password,
      }),
    verifyEmail: (token: string) =>
      request("/api/v1/auth/email/verify", isMessage, "POST", { token }),
    updateProfile: (input: components["schemas"]["ProfileInput"]) =>
      request("/api/v1/me", isMe, "PATCH", input),
    changePassword: (input: components["schemas"]["PasswordInput"]) =>
      request("/api/v1/me/password", isMessage, "POST", input),
    deactivate: (password: string) =>
      request("/api/v1/me/deactivate", isMessage, "POST", { password }),
    sessions: () => request("/api/v1/me/sessions", isSessions),
    revokeSession: (sessionId: string) =>
      request(
        `/api/v1/me/sessions/${encodeURIComponent(sessionId)}`,
        isMessage,
        "DELETE",
      ),
    enrollments: () => request("/api/v1/me/enrollments", isEnrollments),
    saveEnrollment: (input: components["schemas"]["EnrollmentInput"]) =>
      request("/api/v1/me/enrollments", isEnrollments, "PUT", input),
    adminEnrollments: () => request("/api/v1/admin/enrollments", isEnrollments),
    decideEnrollment: (
      id: string,
      input: components["schemas"]["DecisionInput"],
    ) =>
      request(
        `/api/v1/admin/enrollments/${encodeURIComponent(id)}/decision`,
        isMessage,
        "POST",
        input,
      ),
    live: () => request("/api/v1/health/live", isHealth),
    ready: () => request("/api/v1/health/ready", isReady),
    version: () => request("/api/v1/version", isVersion),
  };
}
