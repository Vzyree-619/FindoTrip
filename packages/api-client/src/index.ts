import type { components } from "./schema.d.ts";
import { object } from "./validation/common.ts";
import {
  isHealth,
  isReady,
  isVersion,
  isMessage,
  isMe,
  isTokens,
  isSessions,
  isEnrollments,
  isEnrollmentQueue,
} from "./validation/identity.ts";
import {
  isListing,
  isPublicListing,
  isListings,
  isPublicListings,
  isMedia,
  isMediaList,
} from "./validation/listings.ts";
import {
  isProvider,
  isAvailability,
  isCalendar,
  isInventory,
  isQuote,
  isBooking,
  isBookings,
  isBookingNotifications,
  isPayment,
  isStatement,
  isFinancePage,
  type FinanceSection,
  isResources,
  isAvailableSearch,
} from "./validation/marketplace.ts";
import {
  isReviewPage,
  isWorkspace,
  isReview,
  isReviewList,
  isPrivacyExport,
  isConversations,
  isMessages,
  isChatCommand,
  isPresence,
  isVisitorInbox,
  isVisitorThread,
  isTicketList,
  isTicket,
  isStaffTicket,
  isTemplates,
  isAnnouncementInbox,
  isBroadcast,
  isBroadcasts,
} from "./validation/workspace.ts";
import {
  isAdminAccounts,
  isAdminAccount,
  isAdminBookings,
  isAdminOverview,
  isDiagnostic,
  isAdminOperations,
  isAdminReport,
  isPlatformSettings,
} from "./validation/administration.ts";
import { isAdminAudit } from "./validation/audit.ts";
import { isRequestReport } from "./validation/request-report.ts";
type Schemas = components["schemas"];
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
    createQuote: (id: string, input: Schemas["QuoteInput"]) =>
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
    financePage: (
      section: FinanceSection = "ledger",
      filters: { state?: string; before?: string; mine?: boolean } = {},
    ) => {
      const params = new URLSearchParams({ section });
      if (filters.state) params.set("state", filters.state);
      if (filters.before) params.set("before", filters.before);
      if (filters.mine) params.set("mine", "true");
      return request(
        "/api/v1/finance/statement?" + params,
        (value): value is Schemas["FinancePageResponse"] =>
          isFinancePage(value, section, !!filters.mine),
      );
    },
    finance: () => request("/api/v1/finance", isStatement),
    financeAction: (input: Schemas["FinanceInput"]) =>
      request("/api/v1/finance", isStatement, "POST", input),
    workspace: (
      travelerOnly = false,
      pages: {
        size?: number;
        favorites?: string;
        eligible?: string;
        written?: string;
      } = {},
    ) => {
      const params = new URLSearchParams();
      if (travelerOnly) params.set("traveler_only", "true");
      if (pages.size !== undefined) params.set("page_size", String(pages.size));
      for (const key of ["favorites", "eligible", "written"] as const) {
        const value = pages[key];
        if (value !== undefined) params.set(key + "_after", value);
      }
      return request(
        "/api/v1/me/workspace" + (params.size ? "?" + params : ""),
        (value): value is Schemas["WorkspaceResponse"] =>
          isWorkspace(value, pages.size),
      );
    },
    adminReviews: (filter: "pending" | "hidden" = "pending", after?: string) =>
      request(
        "/api/v1/admin/reviews?" +
          new URLSearchParams({ filter, ...(after ? { after } : {}) }),
        isReviewPage,
      ),
    providerReviews: (
      filter: "unanswered" | "replied" | "all" = "unanswered",
      after?: string,
    ) =>
      request(
        "/api/v1/provider/reviews?" +
          new URLSearchParams({ filter, ...(after ? { after } : {}) }),
        isReviewPage,
      ),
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
      request(
        `/api/v1/admin/audit${query ? `?${query}` : ""}`,
        (value): value is Schemas["AuditResponse"] =>
          isAdminAudit(value, query),
      ),
    adminRequestDiagnostic: (id: string) =>
      request(`/api/v1/admin/requests/${encodeURIComponent(id)}`, isDiagnostic),
    adminOverview: (days: 7 | 28 | 90 = 7) =>
      request(
        `/api/v1/admin/overview?days=${days}`,
        (v): v is Schemas["AdminOverviewResponse"] => isAdminOverview(v, days),
      ),
    adminOperations: () =>
      request("/api/v1/admin/operations", isAdminOperations),
    requestReport: (
      grouping: Schemas["RequestGrouping"],
      filters: {
        from: string;
        to: string;
        kind?: "property" | "vehicle" | "tour";
        waiting?: boolean;
        after?: string;
      },
    ) => {
      const path =
        grouping === "providers"
          ? "/api/v1/admin/reports/providers"
          : "/api/v1/provider/reports/requests";
      const params = new URLSearchParams({
        from: filters.from,
        to: filters.to,
      });
      if (filters.kind) params.set("kind", filters.kind);
      if (filters.waiting) params.set("waiting", "true");
      if (filters.after) params.set("after", filters.after);
      return request(
        path + "?" + params,
        (value): value is Schemas["RequestReportResponse"] =>
          isRequestReport(value, grouping, filters),
      );
    },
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
      request(`/api/v1/catalog${query ? `?${query}` : ""}`, isPublicListings),
    listing: (id: string) =>
      request(`/api/v1/catalog/${encodeURIComponent(id)}`, isPublicListing),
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
    adminEnrollments: (
      options: { status?: string; before?: string; limit?: number } = {},
    ) => {
      const params = new URLSearchParams();
      if (options.status !== undefined) params.set("status", options.status);
      if (options.before !== undefined) params.set("before", options.before);
      if (options.limit !== undefined)
        params.set("limit", String(options.limit));
      const query = params.toString();
      return request(
        "/api/v1/admin/enrollments" + (query ? "?" + query : ""),
        isEnrollmentQueue,
      );
    },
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
