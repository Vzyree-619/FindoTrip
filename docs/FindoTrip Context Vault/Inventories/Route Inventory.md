---
tags: [findotrip, inventory]
status: static-analysis
---

# Route source inventory

Generated from tracked source on 2026-10-29. These are **candidate route files**, not a verified Remix route manifest. Nested legacy folders and flat filenames may not all be registered under the configured Remix v2 convention. Guards listed are detected calls, not proof of complete authorization. Inputs/intents are heuristic extraction; inspect JSON destructuring in source. See [[04 - Architecture and Route Boundaries]].

## app/routes/$.tsx

- Source: [app/routes/$.tsx](file:///Users/fidaali/FindoTrip/app/routes/$.tsx) (149 lines)
- Exports: NotFound, action, loader, meta
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/common/SEOHead`

## app/routes/HotelDetails.jsx

- Source: [app/routes/HotelDetails.jsx](file:///Users/fidaali/FindoTrip/app/routes/HotelDetails.jsx) (124 lines)
- Exports: HotelDetails
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/features/accommodations/Priceing`, `~/components/features/admin/comments`, `~/components/features/admin/guestReview`, `~/components/features/admin/traveler`

## app/routes/_index.jsx

- Source: [app/routes/_index.jsx](file:///Users/fidaali/FindoTrip/app/routes/_index.jsx) (144 lines)
- Exports: Index, loader
- Identity/guard calls: getUser
- Direct database calls: property.findMany, tour.findMany, vehicle.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/chat/PublicChatButton`, `~/components/features/home/AddPage`, `~/components/features/home/CarRentalSection`, `~/components/features/home/FAQSection`, `~/components/features/home/InputForm/InputForm`, `~/components/features/home/Register`, `~/components/features/home/Stays`, `~/components/features/home/TourPackages`, `~/components/layout/Footer`, `~/components/layout/navigation/NavBar`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/_layouts/Layout.jsx

- Source: [app/routes/_layouts/Layout.jsx](file:///Users/fidaali/FindoTrip/app/routes/_layouts/Layout.jsx) (10 lines)
- Exports: no named exports detected
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/$id.jsx

- Source: [app/routes/_toConfigure/$id.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/$id.jsx) (12 lines)
- Exports: Add
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/ActivitiesData.jsx

- Source: [app/routes/_toConfigure/ActivitiesData.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/ActivitiesData.jsx) (45 lines)
- Exports: ActivitiesData, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/CarData.jsx

- Source: [app/routes/_toConfigure/CarData.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/CarData.jsx) (47 lines)
- Exports: CarData, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/HotelPage.jsx

- Source: [app/routes/_toConfigure/HotelPage.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/HotelPage.jsx) (44 lines)
- Exports: HotelPage
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/TourData.jsx

- Source: [app/routes/_toConfigure/TourData.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/TourData.jsx) (41 lines)
- Exports: TourData, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/add.jsx

- Source: [app/routes/_toConfigure/add.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/add.jsx) (17 lines)
- Exports: no named exports detected
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/hotelData.jsx

- Source: [app/routes/_toConfigure/hotelData.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/hotelData.jsx) (41 lines)
- Exports: HotelData, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/hotelList.jsx

- Source: [app/routes/_toConfigure/hotelList.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/hotelList.jsx) (113 lines)
- Exports: HotelList, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/_toConfigure/input.jsx

- Source: [app/routes/_toConfigure/input.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/input.jsx) (54 lines)
- Exports: action
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: facilities, images
- Action branches/literal cases: activity, carRental, hotel, hotelData, tour
- Local dependencies: none

## app/routes/_toConfigure/tourPay.jsx

- Source: [app/routes/_toConfigure/tourPay.jsx](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/tourPay.jsx) (62 lines)
- Exports: TourPay
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/layout/navigation/NavBar`

## app/routes/_toConfigure/upload.ts

- Source: [app/routes/_toConfigure/upload.ts](file:///Users/fidaali/FindoTrip/app/routes/_toConfigure/upload.ts) (61 lines)
- Exports: action
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: images
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/about.tsx

- Source: [app/routes/about.tsx](file:///Users/fidaali/FindoTrip/app/routes/about.tsx) (218 lines)
- Exports: About, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/accessibility.tsx

- Source: [app/routes/accessibility.tsx](file:///Users/fidaali/FindoTrip/app/routes/accessibility.tsx) (189 lines)
- Exports: Accessibility, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/accommodations.tsx

- Source: [app/routes/accommodations.tsx](file:///Users/fidaali/FindoTrip/app/routes/accommodations.tsx) (596 lines)
- Exports: AccommodationsPage, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: property.aggregate, property.count, property.findMany
- Query/form fields: checkIn, checkOut, city, country, guests, maxPrice, minPrice, name, page, search, type
- Action branches/literal cases: none detected
- Local dependencies: `~/components/common/PriceRangeSlider`, `~/components/features/accommodations/PropertyCard`, `~/lib/db/db.server`, `~/lib/property.server`

## app/routes/accommodations_.$id.rooms.$roomId.tsx

- Source: [app/routes/accommodations_.$id.rooms.$roomId.tsx](file:///Users/fidaali/FindoTrip/app/routes/accommodations_.$id.rooms.$roomId.tsx) (575 lines)
- Exports: RoomDetail, loader
- Identity/guard calls: getUser
- Direct database calls: property.findUnique, roomType.findUnique
- Query/form fields: adults, checkIn, checkOut, children
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/date-picker`, `~/lib/auth/auth.server`, `~/lib/availability.server`, `~/lib/db/db.server`, `~/lib/pricing.server`

## app/routes/accommodations_.$id.tsx

- Source: [app/routes/accommodations_.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/accommodations_.$id.tsx) (1037 lines)
- Exports: AccommodationDetail, loader
- Identity/guard calls: getUser, getUserId
- Direct database calls: property.findMany, property.findUnique, roomType.findMany, wishlist.findFirst
- Query/form fields: adults, checkIn, checkOut, children
- Action branches/literal cases: none detected
- Local dependencies: `~/components/chat/ChatInterface`, `~/components/common/FloatingShareButton`, `~/components/common/ShareModal`, `~/components/property/PropertyDetailTabs`, `~/components/property/PropertySearchWidget`, `~/lib/auth/auth.server`, `~/lib/availability.server`, `~/lib/db/db.server`, `~/lib/pricing.server`

## app/routes/admin-access-simple.tsx

- Source: [app/routes/admin-access-simple.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-access-simple.tsx) (156 lines)
- Exports: AdminAccessSimple, loader
- Identity/guard calls: getUser
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`

## app/routes/admin-dashboard.tsx

- Source: [app/routes/admin-dashboard.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-dashboard.tsx) (32 lines)
- Exports: AdminDashboard, loader
- Identity/guard calls: requireAdmin
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin-debug.tsx

- Source: [app/routes/admin-debug.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-debug.tsx) (152 lines)
- Exports: AdminDebug, loader
- Identity/guard calls: getUser, getUserId
- Direct database calls: user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/session.server`

## app/routes/admin-login.tsx

- Source: [app/routes/admin-login.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-login.tsx) (215 lines)
- Exports: AdminLogin, action, loader
- Identity/guard calls: getUserId
- Direct database calls: user.findUnique
- Query/form fields: email, password
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/components/ui/label`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin-secure.tsx

- Source: [app/routes/admin-secure.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-secure.tsx) (383 lines)
- Exports: AdminSecure, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, propertyBooking.count, propertyBooking.findMany, tour.count, tourBooking.count, user.count, user.findMany, vehicle.count, vehicleBooking.count
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin-simple-layout.tsx

- Source: [app/routes/admin-simple-layout.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-simple-layout.tsx) (161 lines)
- Exports: AdminSimpleLayout, loader
- Identity/guard calls: requireAdmin
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/lib/admin.server`

## app/routes/admin-simple.tsx

- Source: [app/routes/admin-simple.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-simple.tsx) (320 lines)
- Exports: AdminSimple, loader
- Identity/guard calls: getUser
- Direct database calls: property.count, propertyBooking.count, propertyBooking.findMany, tour.count, tourBooking.count, user.count, user.findMany, vehicle.count, vehicleBooking.count
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin-test-login.tsx

- Source: [app/routes/admin-test-login.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-test-login.tsx) (122 lines)
- Exports: AdminTestLogin, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: user.findMany, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/admin-test.tsx

- Source: [app/routes/admin-test.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin-test.tsx) (106 lines)
- Exports: AdminTest, loader
- Identity/guard calls: getUser
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`

## app/routes/admin._index.tsx

- Source: [app/routes/admin._index.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin._index.tsx) (556 lines)
- Exports: AdminDashboard, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, propertyBooking.findMany, supportTicket.findMany, tour.count, tourBooking.findMany, vehicle.count, vehicleBooking.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/admin/AdminNavigation`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.analytics.activity.tsx

- Source: [app/routes/admin.analytics.activity.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.analytics.activity.tsx) (860 lines)
- Exports: ActivityLogs, loader
- Identity/guard calls: requireAdmin
- Direct database calls: activityLog.count, activityLog.findMany, activityLog.groupBy, booking.findMany, message.findMany, review.findMany, session.count, user.findMany
- Query/form fields: limit, page, search, type
- Action branches/literal cases: BOOKING_CREATED, MESSAGE_SENT, REVIEW_CREATED, USER_DELETE, USER_LOGIN, USER_REGISTRATION, USER_UPDATE
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.analytics.audit.tsx

- Source: [app/routes/admin.analytics.audit.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.analytics.audit.tsx) (800 lines)
- Exports: AuditLogs, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.count, auditLog.findMany, auditLog.groupBy, user.findMany
- Query/form fields: actionType, date, limit, page, search, severity, user
- Action branches/literal cases: ADMIN_LOGIN, ADMIN_LOGOUT, BOOKING_CANCELLED, DATA_EXPORT, HIGH, LOW, MEDIUM, REFUND_ISSUED, SETTINGS_CHANGED, USER_APPROVED, USER_SUSPENDED
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.analytics.growth.tsx

- Source: [app/routes/admin.analytics.growth.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.analytics.growth.tsx) (847 lines)
- Exports: GrowthMetrics, loader
- Identity/guard calls: requireAdmin
- Direct database calls: booking.aggregate, booking.count, booking.groupBy, marketingSpend.aggregate, user.count
- Query/form fields: period
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.analytics.platform.tsx

- Source: [app/routes/admin.analytics.platform.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.analytics.platform.tsx) (971 lines)
- Exports: PlatformAnalytics, loader
- Identity/guard calls: requireAdmin
- Direct database calls: analytics.aggregate, analytics.count, analytics.groupBy, propertyBooking.aggregate, propertyBooking.count, tourBooking.aggregate, tourBooking.count, user.count, vehicleBooking.aggregate, vehicleBooking.count
- Query/form fields: comparePeriod, period
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.analytics.tsx

- Source: [app/routes/admin.analytics.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.analytics.tsx) (429 lines)
- Exports: AdminAnalytics, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, property.findMany, propertyBooking.aggregate, propertyBooking.count, propertyBooking.findMany, propertyBooking.groupBy, review.aggregate, tour.count, tour.findMany, user.count, vehicle.count, vehicle.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/card`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.approvals.approved.tsx

- Source: [app/routes/admin.approvals.approved.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.approvals.approved.tsx) (531 lines)
- Exports: ApprovedItems, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, property.findMany, tour.count, tour.findMany, user.count, user.findMany, vehicle.count, vehicle.findMany
- Query/form fields: dateFrom, dateTo, search, sort, type
- Action branches/literal cases: property, provider, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.approvals.providers.tsx

- Source: [app/routes/admin.approvals.providers.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.approvals.providers.tsx) (824 lines)
- Exports: PendingProviderApprovals, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: notification.create, propertyOwner.updateMany, tourGuide.updateMany, user.count, user.findMany, user.findUnique, user.update, vehicleOwner.updateMany
- Query/form fields: action, notes, providerId, reason, role, search, sort
- Action branches/literal cases: BUSINESS_LICENSE, DRIVING_LICENSE, INSURANCE_DOCUMENT, NATIONAL_ID, PASSPORT, PROPERTY_OWNER, TAX_CERTIFICATE, TOUR_GUIDE, TOUR_GUIDE_LICENSE, VEHICLE_OWNER, VEHICLE_REGISTRATION, approve, reject, request_info, toggle_verify
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.approvals.rejected.tsx

- Source: [app/routes/admin.approvals.rejected.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.approvals.rejected.tsx) (628 lines)
- Exports: RejectedItems, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, property.findMany, property.update, tour.count, tour.findMany, tour.update, user.count, user.findMany, vehicle.count, vehicle.findMany, vehicle.update
- Query/form fields: action, dateFrom, dateTo, itemId, itemType, search, sort, type
- Action branches/literal cases: overturn_rejection, property, provider, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.approvals.services.tsx

- Source: [app/routes/admin.approvals.services.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.approvals.services.tsx) (908 lines)
- Exports: PendingServiceApprovals, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, property.findMany, property.update, roomType.updateMany, tour.count, tour.findMany, tour.update, vehicle.count, vehicle.findMany, vehicle.update
- Query/form fields: action, notes, reason, search, serviceId, serviceType, sort, status
- Action branches/literal cases: approve, property, reject, request_changes, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.approvals.tsx

- Source: [app/routes/admin.approvals.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.approvals.tsx) (613 lines)
- Exports: AdminApprovals, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.findMany, property.update, tour.findMany, tour.update, user.findMany, user.update, vehicle.findMany, vehicle.update
- Query/form fields: action, id, reason, tab, type
- Action branches/literal cases: PROPERTY_OWNER, TOUR_GUIDE, VEHICLE_OWNER, approve, reject
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.audit.tsx

- Source: [app/routes/admin.audit.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.audit.tsx) (592 lines)
- Exports: AdminAudit, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.count, auditLog.findMany, auditLog.groupBy
- Query/form fields: action, dateFrom, dateTo, limit, page, search, user
- Action branches/literal cases: BOOKING_CANCELLED, BOOKING_CREATED, LOGIN, LOGOUT, PAYMENT_PROCESSED, PROPERTY_APPROVED, SETTINGS_UPDATE, SUPPORT_REPLY, TOUR_APPROVED, USER_CREATED, USER_DELETED, USER_UPDATED, VEHICLE_APPROVED
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.$bookingId.tsx

- Source: [app/routes/admin.bookings.$bookingId.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.$bookingId.tsx) (849 lines)
- Exports: BookingDetails, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.findMany, propertyBooking.findMany, propertyBooking.findUnique, propertyBooking.updateMany, tourBooking.findMany, tourBooking.findUnique, tourBooking.updateMany, vehicleBooking.findMany, vehicleBooking.findUnique, vehicleBooking.updateMany
- Query/form fields: action, reason, refundAmount
- Action branches/literal cases: CANCELLED, COMPLETED, CONFIRMED, PENDING, PROPERTY, TOUR, VEHICLE, cancel_booking, confirm_booking, issue_refund
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.all.tsx

- Source: [app/routes/admin.bookings.all.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.all.tsx) (898 lines)
- Exports: AllBookings, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.findMany, propertyBooking.aggregate, propertyBooking.count, propertyBooking.findMany, propertyBooking.update, tourBooking.aggregate, tourBooking.count, tourBooking.findMany, tourBooking.update, vehicleBooking.aggregate, vehicleBooking.count, vehicleBooking.findMany, vehicleBooking.update
- Query/form fields: action, bookingId, bookingType, dateFrom, dateTo, limit, page, reason, search, sort, status, type
- Action branches/literal cases: CANCELLED, COMPLETED, CONFIRMED, PENDING, cancel_booking, confirm_booking, property, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.calendar.tsx

- Source: [app/routes/admin.bookings.calendar.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.calendar.tsx) (556 lines)
- Exports: BookingCalendar, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.findMany, tourBooking.findMany, vehicleBooking.findMany
- Query/form fields: date, status, type, view
- Action branches/literal cases: CANCELLED, COMPLETED, CONFIRMED, PENDING, PROPERTY, TOUR, VEHICLE
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.cancelled.tsx

- Source: [app/routes/admin.bookings.cancelled.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.cancelled.tsx) (486 lines)
- Exports: CancelledBookings, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.count, propertyBooking.findMany, tourBooking.count, tourBooking.findMany, vehicleBooking.count, vehicleBooking.findMany
- Query/form fields: dateFrom, dateTo, limit, page, search, sort, type
- Action branches/literal cases: property, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.completed.tsx

- Source: [app/routes/admin.bookings.completed.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.completed.tsx) (476 lines)
- Exports: CompletedBookings, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.count, propertyBooking.findMany, tourBooking.count, tourBooking.findMany, vehicleBooking.count, vehicleBooking.findMany
- Query/form fields: dateFrom, dateTo, limit, page, search, sort, type
- Action branches/literal cases: property, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.confirmed.tsx

- Source: [app/routes/admin.bookings.confirmed.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.confirmed.tsx) (475 lines)
- Exports: ConfirmedBookings, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.count, propertyBooking.findMany, tourBooking.count, tourBooking.findMany, vehicleBooking.count, vehicleBooking.findMany
- Query/form fields: dateFrom, dateTo, limit, page, search, sort, type
- Action branches/literal cases: property, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.pending.tsx

- Source: [app/routes/admin.bookings.pending.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.pending.tsx) (655 lines)
- Exports: PendingBookings, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.count, propertyBooking.findMany, propertyBooking.update, tourBooking.count, tourBooking.findMany, tourBooking.update, vehicleBooking.count, vehicleBooking.findMany, vehicleBooking.update
- Query/form fields: action, bookingId, bookingType, dateFrom, dateTo, limit, page, reason, search, sort, type
- Action branches/literal cases: cancel_booking, confirm_booking, property, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.bookings.tsx

- Source: [app/routes/admin.bookings.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.bookings.tsx) (671 lines)
- Exports: AdminBookings, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.count, propertyBooking.findMany, propertyBooking.update, tourBooking.count, tourBooking.findMany, tourBooking.update, vehicleBooking.count, vehicleBooking.findMany, vehicleBooking.update
- Query/form fields: action, bookingId, bookingType, limit, page, reason, search, status, type
- Action branches/literal cases: CANCELLED, CONFIRMED, PENDING, cancel, confirm, property, tour, vehicle
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.content.media.tsx

- Source: [app/routes/admin.content.media.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.content.media.tsx) (557 lines)
- Exports: MediaManagement, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.findMany, tour.findMany, vehicle.findMany
- Query/form fields: action, page, search, type
- Action branches/literal cases: analyze_media, refresh_media
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.content.moderation.tsx

- Source: [app/routes/admin.content.moderation.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.content.moderation.tsx) (6 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/admin.content.reviews.tsx

- Source: [app/routes/admin.content.reviews.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.content.reviews.tsx) (665 lines)
- Exports: ReviewModeration, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.findMany, review.count, review.findMany, review.update
- Query/form fields: action, dateFrom, dateTo, limit, page, reason, reviewId, search, sort, status
- Action branches/literal cases: approve_review, flag_review, reject_review, unflag_review
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.dashboard.tsx

- Source: [app/routes/admin.dashboard.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.dashboard.tsx) (671 lines)
- Exports: AdminDashboard, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.findMany, property.count, propertyBooking.aggregate, propertyBooking.count, propertyBooking.findMany, review.aggregate, review.count, supportTicket.count, supportTicket.findMany, tour.count, tourBooking.aggregate, tourBooking.count, tourBooking.findMany, user.count, user.findMany, vehicle.count, vehicleBooking.aggregate, vehicleBooking.count, vehicleBooking.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.financial.revenue.tsx

- Source: [app/routes/admin.financial.revenue.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.financial.revenue.tsx) (809 lines)
- Exports: RevenueOverview, loader
- Identity/guard calls: requireAdmin
- Direct database calls: payment.aggregate, payment.groupBy, property.findMany, propertyBooking.aggregate, propertyBooking.findMany, propertyBooking.groupBy, tourBooking.aggregate, vehicleBooking.aggregate
- Query/form fields: dateFrom, dateTo, paymentMethod, serviceType
- Action branches/literal cases: BANK_TRANSFER, CASH, CREDIT_CARD, CRYPTO, DEBIT_CARD, MOBILE_WALLET, PROPERTY, TOUR, VEHICLE
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.jobs.$id.edit.tsx

- Source: [app/routes/admin.jobs.$id.edit.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.jobs.$id.edit.tsx) (457 lines)
- Exports: EditJob, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: job.findUnique, job.update
- Query/form fields: applicationEmail, applicationUrl, benefits, department, description, expiresAt, isActive, isPublished, location, requirements, responsibilities, salaryRange, title, type
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.jobs.new.tsx

- Source: [app/routes/admin.jobs.new.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.jobs.new.tsx) (432 lines)
- Exports: NewJob, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: job.create
- Query/form fields: applicationEmail, applicationUrl, benefits, department, description, expiresAt, isActive, isPublished, location, requirements, responsibilities, salaryRange, title, type
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.jobs.tsx

- Source: [app/routes/admin.jobs.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.jobs.tsx) (361 lines)
- Exports: AdminJobs, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: job.delete, job.findMany, job.findUnique, job.update
- Query/form fields: action, jobId, search, status
- Action branches/literal cases: delete, toggle-active, toggle-published
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/input`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.login.tsx

- Source: [app/routes/admin.login.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.login.tsx) (262 lines)
- Exports: AdminLogin, action, loader
- Identity/guard calls: getUser
- Direct database calls: auditLog.create, user.findUnique, user.update
- Query/form fields: email, password, remember
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin.moderation.tsx

- Source: [app/routes/admin.moderation.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.moderation.tsx) (339 lines)
- Exports: AdminModeration, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.findMany, property.update, tour.findMany, tour.update, vehicle.findMany, vehicle.update
- Query/form fields: action, intent, itemId, itemType
- Action branches/literal cases: APPROVED, PENDING, REJECTED, approve, property, reject, tour, vehicle
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.network.tsx

- Source: [app/routes/admin.network.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.network.tsx) (342 lines)
- Exports: NetworkManagement, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, property.groupBy, propertyBooking.count, tour.count, tourBooking.count, user.count, vehicle.count, vehicleBooking.count
- Query/form fields: action
- Action branches/literal cases: error, health_check, healthy, refresh_stats, warning
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.properties.$id.calendar.tsx

- Source: [app/routes/admin.properties.$id.calendar.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.properties.$id.calendar.tsx) (444 lines)
- Exports: AdminPropertyCalendar, loader
- Identity/guard calls: requireAdmin
- Direct database calls: discountRule.findMany, property.findUnique, propertyBooking.findMany, seasonalPricing.findMany, specialEventPricing.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/calendar/BulkEditModal`, `~/components/calendar/DateEditModal`, `~/components/calendar/RoomCalendar`, `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.properties.$id.tsx

- Source: [app/routes/admin.properties.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.properties.$id.tsx) (412 lines)
- Exports: AdminPropertyView, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.findUnique, propertyBooking.aggregate, propertyBooking.count, propertyBooking.findMany, review.aggregate
- Query/form fields: none detected
- Action branches/literal cases: APPROVED, BASIC, PENDING, REJECTED, VERIFIED
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.reports.tsx

- Source: [app/routes/admin.reports.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.reports.tsx) (727 lines)
- Exports: AdminReports, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.findMany, propertyBooking.aggregate, propertyBooking.count, propertyBooking.findMany, tour.findMany, tourBooking.aggregate, tourBooking.count, tourBooking.findMany, user.count, vehicle.findMany, vehicleBooking.aggregate, vehicleBooking.count, vehicleBooking.findMany
- Query/form fields: period, service
- Action branches/literal cases: 1y, 30d, 7d, 90d
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.reviews.all.tsx

- Source: [app/routes/admin.reviews.all.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.reviews.all.tsx) (1018 lines)
- Exports: AllReviews, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: review.aggregate, review.count, review.delete, review.findMany, review.update
- Query/form fields: action, dateFrom, dateTo, editedContent, hasResponse, limit, page, rating, reason, reviewId, search, serviceType, sort, status
- Action branches/literal cases: PROPERTY, TOUR, VEHICLE, edit, feature, hide, remove, unfeature, unhide
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.reviews.flagged.tsx

- Source: [app/routes/admin.reviews.flagged.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.reviews.flagged.tsx) (552 lines)
- Exports: FlaggedReviews, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: review.aggregate, review.count, review.delete, review.deleteMany, review.findMany, review.groupBy, review.update, review.updateMany
- Query/form fields: action, page, reason, reviewId, reviewIds, search
- Action branches/literal cases: approve_flagged, bulk_approve, bulk_delete, delete_flagged, reject_flagged, unflag_review
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.reviews.moderation.tsx

- Source: [app/routes/admin.reviews.moderation.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.reviews.moderation.tsx) (569 lines)
- Exports: ReviewModeration, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: review.aggregate, review.count, review.delete, review.findMany, review.update
- Query/form fields: action, page, rating, reason, reviewId, search, status
- Action branches/literal cases: approve_review, delete_review, flag_review, reject_review, unflag_review
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.security.tsx

- Source: [app/routes/admin.security.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.security.tsx) (649 lines)
- Exports: SecurityManagement, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.count, auditLog.findMany, auditLog.groupBy, user.findMany, user.update
- Query/form fields: action, ipAddress, page, reason, search, severity, type, userId
- Action branches/literal cases: block_ip, critical, force_logout, high, low, medium, reset_login_attempts, unblock_ip, unlock_user
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.services.featured.tsx

- Source: [app/routes/admin.services.featured.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.services.featured.tsx) (825 lines)
- Exports: FeaturedServicesManagement, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, property.findMany, property.update, propertyBooking.aggregate, tour.count, tour.findMany, tour.update, tourBooking.aggregate, vehicle.count, vehicle.findMany, vehicle.update, vehicleBooking.aggregate
- Query/form fields: action, duration, limit, page, search, serviceId, serviceType, sort, status, type
- Action branches/literal cases: PROPERTY, TOUR, VEHICLE, extend_promotion, remove_featured
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.services.properties.tsx

- Source: [app/routes/admin.services.properties.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.services.properties.tsx) (1086 lines)
- Exports: PropertiesManagement, loader
- Identity/guard calls: requireAdmin
- Direct database calls: property.count, property.findMany, propertyBooking.aggregate, propertyBooking.count, propertyBooking.findFirst
- Query/form fields: limit, location, owner, page, priceRange, rating, search, sort, status, type, view
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.services.tours.tsx

- Source: [app/routes/admin.services.tours.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.services.tours.tsx) (868 lines)
- Exports: ToursManagement, loader
- Identity/guard calls: requireAdmin
- Direct database calls: tour.count, tour.findMany, tourBooking.aggregate, tourBooking.findFirst
- Query/form fields: category, guide, limit, location, page, priceRange, rating, search, sort, status, view
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.services.vehicles.tsx

- Source: [app/routes/admin.services.vehicles.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.services.vehicles.tsx) (873 lines)
- Exports: VehiclesManagement, loader
- Identity/guard calls: requireAdmin
- Direct database calls: vehicle.count, vehicle.findMany, vehicleBooking.aggregate, vehicleBooking.findFirst
- Query/form fields: limit, location, owner, page, priceRange, rating, search, sort, status, type, view
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.settings.emails.tsx

- Source: [app/routes/admin.settings.emails.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.settings.emails.tsx) (913 lines)
- Exports: EmailTemplates, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: emailLog.count, emailLog.create, emailTemplate.count, emailTemplate.create, emailTemplate.delete, emailTemplate.findMany, emailTemplate.findUnique, emailTemplate.groupBy, emailTemplate.update
- Query/form fields: action, body, category, description, fromEmail, fromName, isEnabled, name, search, subject, templateId, testEmail
- Action branches/literal cases: ADMIN, CUSTOMER, PROVIDER, create_template, delete_template, duplicate_template, send_test_email, toggle_template, update_template
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.settings.general.tsx

- Source: [app/routes/admin.settings.general.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.settings.general.tsx) (984 lines)
- Exports: GeneralSettings, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: none detected; may delegate to services
- Query/form fields: acceptedMethods, action, backupGateway, commissionRate, dateFormat, defaultCurrency, defaultLanguage, estimatedEndTime, features, isEnabled, limits, message, platformDescription, platformName, primaryGateway, supportEmail, supportHours, supportPhone, taxRate, testMode, timeFormat, timezone
- Action branches/literal cases: save_feature_toggles, save_general_settings, save_payment_gateways, save_platform_limits, toggle_maintenance_mode
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.settings.notifications.tsx

- Source: [app/routes/admin.settings.notifications.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.settings.notifications.tsx) (1099 lines)
- Exports: NotificationSettings, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: adminNotificationRecipient.create, adminNotificationRecipient.delete, adminNotificationRecipient.findMany, adminNotificationRecipient.findUnique, notificationLog.count, notificationLog.create, notificationSettings.findFirst, notificationSettings.upsert, pushNotificationSettings.findFirst, pushNotificationSettings.upsert, smsSettings.findFirst, smsSettings.upsert
- Query/form fields: action, adminNotifications, email, isSmsEnabled, name, phoneNumber, pushSettings, recipient, recipientId, smsSettings, type, userNotifications
- Action branches/literal cases: add_admin_recipient, remove_admin_recipient, save_admin_notifications, save_push_settings, save_sms_settings, save_user_notifications, test_notification
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.settings.platform.tsx

- Source: [app/routes/admin.settings.platform.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.settings.platform.tsx) (12 lines)
- Exports: AdminSettingsPlatformRedirect, loader
- Identity/guard calls: requireAdmin
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/admin.server`

## app/routes/admin.settings.security.tsx

- Source: [app/routes/admin.settings.security.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.settings.security.tsx) (1460 lines)
- Exports: SecuritySettings, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.count, backupInfo.create, backupInfo.findFirst, blockedIP.create, blockedIP.delete, blockedIP.findMany, blockedIP.findUnique, failedLoginAttempt.count, securitySettings.findFirst, securitySettings.upsert
- Query/form fields: action, auditLogging, backupSettings, dataEncryption, ipAddress, ipId, passwordRequirements, rateLimiting, reason, sessionSettings, twoFactorAuth
- Action branches/literal cases: block_ip, create_backup, save_2fa_settings, save_audit_logging, save_backup_settings, save_encryption_settings, save_password_requirements, save_rate_limiting, save_session_settings, unblock_ip
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.settings.tsx

- Source: [app/routes/admin.settings.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.settings.tsx) (725 lines)
- Exports: AdminSettings, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: none detected; may delegate to services
- Query/form fields: action, section, settings
- Action branches/literal cases: business, features, general, integrations, limits, notifications, security
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.attachments.tsx

- Source: [app/routes/admin.support.attachments.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.attachments.tsx) (695 lines)
- Exports: Attachments, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportAttachment.aggregate, supportAttachment.count, supportAttachment.create, supportAttachment.delete, supportAttachment.findMany
- Query/form fields: action, attachmentId, description, file, fileType, limit, page, search, ticketId
- Action branches/literal cases: ARCHIVE, AUDIO, DOCUMENT, IMAGE, VIDEO, delete, upload
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.automation.tsx

- Source: [app/routes/admin.support.automation.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.automation.tsx) (955 lines)
- Exports: Automation, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: automationExecution.count, automationExecution.create, automationExecution.findMany, automationRule.count, automationRule.create, automationRule.delete, automationRule.findMany, automationRule.findUnique, automationRule.update
- Query/form fields: action, actions, conditions, description, isActive, limit, name, page, ruleId, search, status, trigger, type
- Action branches/literal cases: AUTO_ASSIGNMENT, AUTO_ESCALATION, AUTO_REPLY, REMINDER, create_rule, delete_rule, test_rule, toggle_rule, update_rule
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.canned-responses.tsx

- Source: [app/routes/admin.support.canned-responses.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.canned-responses.tsx) (826 lines)
- Exports: CannedResponses, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: cannedResponse.count, cannedResponse.create, cannedResponse.delete, cannedResponse.findMany, cannedResponse.findUnique, cannedResponse.update
- Query/form fields: action, category, content, isActive, limit, page, responseId, search, tags, title
- Action branches/literal cases: ACCOUNT, BILLING, BOOKING, ESCALATION, GENERAL, TECHNICAL, create, delete, duplicate, update, use
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.conversations.tsx

- Source: [app/routes/admin.support.conversations.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.conversations.tsx) (680 lines)
- Exports: AllConversations, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportMessage.count, supportTicket.count, supportTicket.findMany
- Query/form fields: conversationType, dateFrom, dateTo, limit, page, search, status
- Action branches/literal cases: ACCOUNT_ISSUES, ASSIGNED, BOOKING_ISSUES, CLOSED, CUSTOMER, FEATURE_REQUESTS, HIGH, IN_PROGRESS, LOW, MEDIUM, NEW, OTHER, PAYMENT_PROBLEMS, POLICY_QUESTIONS, PROPERTY_OWNER, RESOLVED, REVIEW_DISPUTES, SERVICE_LISTING, TECHNICAL_ISSUES, TOUR_GUIDE, VEHICLE_OWNER, WAITING
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.escalated.tsx

- Source: [app/routes/admin.support.escalated.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.escalated.tsx) (714 lines)
- Exports: EscalatedIssues, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportTicket.aggregate, supportTicket.count, supportTicket.findMany, supportTicket.groupBy
- Query/form fields: dateFrom, dateTo, escalationType, limit, page, priority, search
- Action branches/literal cases: ACCOUNT_ISSUES, ASSIGNED, BOOKING_ISSUES, CLOSED, CUSTOMER, FEATURE_REQUESTS, HIGH, IN_PROGRESS, LOW, MEDIUM, NEW, OTHER, PAYMENT_PROBLEMS, POLICY_QUESTIONS, PROPERTY_OWNER, RESOLVED, REVIEW_DISPUTES, SERVICE_LISTING, TECHNICAL_ISSUES, TOUR_GUIDE, VEHICLE_OWNER, WAITING
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.internal-notes.tsx

- Source: [app/routes/admin.support.internal-notes.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.internal-notes.tsx) (698 lines)
- Exports: InternalNotes, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportMessage.count, supportMessage.create, supportMessage.delete, supportMessage.findMany, supportMessage.groupBy, supportMessage.update, user.findUnique
- Query/form fields: action, author, content, limit, noteId, page, search, tags, ticketId
- Action branches/literal cases: ASSIGNED, CLOSED, HIGH, IN_PROGRESS, LOW, MEDIUM, NEW, RESOLVED, WAITING, create, delete, update
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.quick-actions.tsx

- Source: [app/routes/admin.support.quick-actions.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.quick-actions.tsx) (612 lines)
- Exports: QuickActions, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: activityLog.findMany, supportMessage.create, supportTicket.findMany, supportTicket.update, user.findMany
- Query/form fields: action, assigneeId, priority, reason, status, ticketId, userId
- Action branches/literal cases: access_account, assign_ticket, change_priority, change_status, escalate_ticket, reset_password
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.sla-tracking.tsx

- Source: [app/routes/admin.support.sla-tracking.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.sla-tracking.tsx) (596 lines)
- Exports: SLATracking, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportTicket.aggregate, supportTicket.count, supportTicket.findMany
- Query/form fields: dateFrom, dateTo, priority
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.status-actions.tsx

- Source: [app/routes/admin.support.status-actions.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.status-actions.tsx) (1053 lines)
- Exports: StatusActions, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportMessage.create, supportTicket.aggregate, supportTicket.count, supportTicket.findMany, supportTicket.update
- Query/form fields: action, assignedTo, category, closingNotes, dateFrom, dateTo, escalationReason, limit, message, moreInfoRequest, page, priority, resolutionSummary, search, sort, status, ticketId, userType
- Action branches/literal cases: ACCOUNT_ISSUES, ASSIGNED, BOOKING_ISSUES, CLOSED, FEATURE_REQUESTS, HIGH, IN_PROGRESS, LOW, MEDIUM, NEW, OTHER, PAYMENT_PROBLEMS, POLICY_QUESTIONS, RESOLVED, REVIEW_DISPUTES, SERVICE_LISTING, TECHNICAL_ISSUES, WAITING, add_message, assign_ticket, close_ticket, escalate, mark_resolved, request_more_info, update_priority, update_status
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.ticket.$ticketId.tsx

- Source: [app/routes/admin.support.ticket.$ticketId.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.ticket.$ticketId.tsx) (907 lines)
- Exports: TicketDetails, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.findMany, supportMessage.create, supportTicket.findMany, supportTicket.findUnique, supportTicket.update, tourBooking.findMany, vehicleBooking.findMany
- Query/form fields: action, assignedTo, isInternal, message, priority, status
- Action branches/literal cases: ACCOUNT_ISSUES, ASSIGNED, BOOKING_ISSUES, CLOSED, FEATURE_REQUESTS, HIGH, IN_PROGRESS, LOW, MEDIUM, NEW, OTHER, PAYMENT_PROBLEMS, POLICY_QUESTIONS, RESOLVED, REVIEW_DISPUTES, SERVICE_LISTING, TECHNICAL_ISSUES, WAITING, add_message, assign_ticket, update_priority, update_status
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.tickets.tsx

- Source: [app/routes/admin.support.tickets.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.tickets.tsx) (921 lines)
- Exports: SupportTickets, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportMessage.create, supportTicket.aggregate, supportTicket.count, supportTicket.findMany, supportTicket.update
- Query/form fields: action, assignedTo, category, dateFrom, dateTo, limit, message, page, priority, search, sort, status, ticketId, userType
- Action branches/literal cases: ACCOUNT_ISSUES, BOOKING_ISSUES, CLOSED, FEATURE_REQUESTS, HIGH, IN_PROGRESS, LOW, NEW, NORMAL, OTHER, PAYMENT_PROBLEMS, POLICY_QUESTIONS, RESOLVED, REVIEW_DISPUTES, SERVICE_LISTING, TECHNICAL_ISSUES, WAITING, add_message, assign_ticket, update_priority, update_status
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.support.tsx

- Source: [app/routes/admin.support.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.support.tsx) (615 lines)
- Exports: AdminSupport, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: supportMessage.create, supportTicket.count, supportTicket.findMany, supportTicket.update
- Query/form fields: action, category, limit, message, page, priority, search, status, ticketId
- Action branches/literal cases: ACCOUNT, BOOKING, CLOSED, HIGH, IN_PROGRESS, LOW, NEW, NORMAL, PAYMENT, RESOLVED, TECHNICAL, URGENT, reply, update_priority, update_status
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.system.database.tsx

- Source: [app/routes/admin.system.database.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.system.database.tsx) (775 lines)
- Exports: DatabaseStatus, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: none detected; may delegate to services
- Query/form fields: action, backupId, task
- Action branches/literal cases: connected, create_backup, disconnected, optimize_indexes, restore_backup, run_maintenance
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.system.errors.tsx

- Source: [app/routes/admin.system.errors.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.system.errors.tsx) (684 lines)
- Exports: ErrorLogs, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: errorLog.count, errorLog.findMany, errorLog.groupBy, errorLog.update
- Query/form fields: action, assigneeId, date, errorId, limit, page, reason, resolution, search, severity, status, type
- Action branches/literal cases: ASSIGNED, CRITICAL, INFO, OPEN, RESOLVED, WARNING, assign_error, mark_resolved, reopen_error
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.system.health.tsx

- Source: [app/routes/admin.system.health.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.system.health.tsx) (485 lines)
- Exports: SystemHealth, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.aggregate, propertyBooking.count, supportTicket.count, tourBooking.count, user.count, user.findMany, vehicleBooking.count
- Query/form fields: none detected
- Action branches/literal cases: ERROR, INFO, WARNING, critical, healthy, warning
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.system.tsx

- Source: [app/routes/admin.system.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.system.tsx) (394 lines)
- Exports: SystemMonitoring, loader
- Identity/guard calls: requireAdmin
- Direct database calls: conversation.count, propertyBooking.aggregate, propertyBooking.count, tourBooking.count, user.count, user.findMany, vehicleBooking.count
- Query/form fields: none detected
- Action branches/literal cases: ERROR, INFO, WARNING, critical, healthy, warning
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin.tsx

- Source: [app/routes/admin.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.tsx) (419 lines)
- Exports: AdminLayout, loader
- Identity/guard calls: requireAdmin
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/lib/admin.server`

## app/routes/admin.users.$userId.tsx

- Source: [app/routes/admin.users.$userId.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.$userId.tsx) (897 lines)
- Exports: UserDetails, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.findMany, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: CUSTOMER, PROPERTY_OWNER, TOUR_GUIDE, VEHICLE_OWNER
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.users.admins.tsx

- Source: [app/routes/admin.users.admins.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.admins.tsx) (618 lines)
- Exports: Admins, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.count, user.count, user.findMany, user.findUnique, user.update
- Query/form fields: action, adminId, dateFrom, dateTo, email, limit, name, page, search, sort, status
- Action branches/literal cases: add_admin, revoke_admin
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.users.all.tsx

- Source: [app/routes/admin.users.all.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.all.tsx) (1379 lines)
- Exports: AllUsers, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: auditLog.findMany, user.count, user.findMany, user.update
- Query/form fields: action, dateFrom, dateTo, limit, page, reason, role, search, sort, status, userId
- Action branches/literal cases: CUSTOMER, PROPERTY_OWNER, SUPER_ADMIN, TOUR_GUIDE, VEHICLE_OWNER, activate_user, ban_user, deactivate_user, unban_user, unverify_user, verify_user
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.users.customers.tsx

- Source: [app/routes/admin.users.customers.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.customers.tsx) (610 lines)
- Exports: Customers, loader
- Identity/guard calls: requireAdmin
- Direct database calls: user.count, user.findMany
- Query/form fields: dateFrom, dateTo, limit, page, search, sort, status
- Action branches/literal cases: Gold, Premium, VIP
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.users.property-owners.tsx

- Source: [app/routes/admin.users.property-owners.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.property-owners.tsx) (611 lines)
- Exports: PropertyOwners, loader
- Identity/guard calls: requireAdmin
- Direct database calls: propertyBooking.aggregate, propertyBooking.count, review.aggregate, user.count, user.findMany
- Query/form fields: dateFrom, dateTo, limit, page, search, sort, status
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.users.tour-guides.tsx

- Source: [app/routes/admin.users.tour-guides.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.tour-guides.tsx) (564 lines)
- Exports: TourGuides, loader
- Identity/guard calls: requireAdmin
- Direct database calls: review.aggregate, tourBooking.aggregate, tourBooking.count, user.count, user.findMany
- Query/form fields: dateFrom, dateTo, limit, page, search, sort, status
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.users.tsx

- Source: [app/routes/admin.users.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.tsx) (484 lines)
- Exports: AdminUsers, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: user.count, user.delete, user.findMany, user.groupBy, user.update
- Query/form fields: action, limit, page, reason, role, search, status, userId
- Action branches/literal cases: CUSTOMER, PROPERTY_OWNER, SUPER_ADMIN, TOUR_GUIDE, VEHICLE_OWNER, delete, unverify, verify
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin.users.vehicle-owners.tsx

- Source: [app/routes/admin.users.vehicle-owners.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin.users.vehicle-owners.tsx) (565 lines)
- Exports: VehicleOwners, loader
- Identity/guard calls: requireAdmin
- Direct database calls: review.aggregate, user.count, user.findMany, vehicleBooking.aggregate, vehicleBooking.count
- Query/form fields: dateFrom, dateTo, limit, page, search, sort, status
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/admin.server`, `~/lib/db/db.server`

## app/routes/admin/analytics.tsx

- Source: [app/routes/admin/analytics.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/analytics.tsx) (453 lines)
- Exports: AdminAnalytics, loader
- Identity/guard calls: requireUserId
- Direct database calls: supportMessage.count, supportTicket.count, supportTicket.findMany, supportTicket.groupBy, user.count, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin/analytics/chat.tsx

- Source: [app/routes/admin/analytics/chat.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/analytics/chat.tsx) (434 lines)
- Exports: AdminChatAnalytics, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique
- Query/form fields: period
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/badge`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/utils/chat-analytics.server`

## app/routes/admin/approvals.tsx

- Source: [app/routes/admin/approvals.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/approvals.tsx) (514 lines)
- Exports: AdminApprovals, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: notification.create, property.findMany, property.findUnique, property.update, tour.findMany, tour.findUnique, tour.update, vehicle.findMany, vehicle.findUnique, vehicle.update
- Query/form fields: action, id, rejectionReason, type
- Action branches/literal cases: approve, reject
- Local dependencies: `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin/broadcast.tsx

- Source: [app/routes/admin/broadcast.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/broadcast.tsx) (527 lines)
- Exports: AdminBroadcast, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: notification.create, supportBroadcast.create, supportBroadcast.delete, supportBroadcast.findMany, supportBroadcast.findUnique, supportBroadcast.update, supportMessage.create, supportTicket.create, supportTicket.findFirst, user.findMany, user.findUnique, user.groupBy
- Query/form fields: broadcastId, category, expiresAt, intent, message, scheduledAt, targetProviders, targetRoles, title
- Action branches/literal cases: createBroadcast, deleteBroadcast, sendBroadcast
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin/chat-debug.tsx

- Source: [app/routes/admin/chat-debug.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/chat-debug.tsx) (61 lines)
- Exports: ChatDebug, loader
- Identity/guard calls: requireUserId
- Direct database calls: message.count, message.findMany, notification.count, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin/live.tsx

- Source: [app/routes/admin/live.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/live.tsx) (367 lines)
- Exports: AdminLiveMonitor, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: CLOSED, ESCALATED, HIGH, IN_PROGRESS, LOW, NEW, NORMAL, RESOLVED, URGENT, WAITING
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/utils/chat-analytics.server`

## app/routes/admin/moderation.tsx

- Source: [app/routes/admin/moderation.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/moderation.tsx) (781 lines)
- Exports: AdminModeration, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: abuseReport.findMany, abuseReport.update, supportMessage.create, supportMessage.update, user.findUnique, user.update, userFlag.findMany, userFlag.update, userViolation.create, userViolation.findMany
- Query/form fields: adminNotes, duration, flagId, intent, messageId, reason, reportId, search, status, targetUserId, warningMessage
- Action branches/literal cases: banUser, critical, deleteMessage, dismissFlag, dismissed, harassment, high, inappropriate, low, medium, other, pending, resolved, reviewed, scam, spam, suspendUser, updateReportStatus, warnUser
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin/performance.tsx

- Source: [app/routes/admin/performance.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/performance.tsx) (404 lines)
- Exports: AdminPerformance, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique
- Query/form fields: period
- Action branches/literal cases: excellent, fair, good, poor
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/utils/performance-scoring.server`

## app/routes/admin/security.tsx

- Source: [app/routes/admin/security.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/security.tsx) (551 lines)
- Exports: AdminSecurity, loader
- Identity/guard calls: requireUserId
- Direct database calls: abuseReport.count, abuseReport.groupBy, chatAuditLog.count, chatAuditLog.findMany, chatAuditLog.groupBy, supportMessage.count, user.count, user.findUnique, userFlag.count, userFlag.groupBy, userViolation.count, userViolation.groupBy
- Query/form fields: none detected
- Action branches/literal cases: abuse_reported, critical, failed_login, high, low, medium, rate_limit_exceeded, suspicious_activity, user_banned, user_flagged, user_suspended
- Local dependencies: `~/components/ui/badge`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin/services.tsx

- Source: [app/routes/admin/services.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/services.tsx) (517 lines)
- Exports: AdminServices, action, loader
- Identity/guard calls: requireAdmin
- Direct database calls: notification.create, property.findMany, property.findUnique, property.update, tour.findMany, tour.findUnique, tour.update, vehicle.findMany, vehicle.findUnique, vehicle.update
- Query/form fields: action, id, rejectionReason, type
- Action branches/literal cases: approve, reject
- Local dependencies: `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/admin/support.tsx

- Source: [app/routes/admin/support.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/support.tsx) (674 lines)
- Exports: AdminSupport, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: responseTemplate.findMany, supportAnalytics.findFirst, supportTicket.findMany, supportTicket.update, user.findMany, user.findUnique
- Query/form fields: assignedTo, assignedToId, category, intent, priority, providerRole, reason, resolution, search, status, ticketId
- Action branches/literal cases: CLOSED, ESCALATED, HIGH, IN_PROGRESS, LOW, NEW, NORMAL, RESOLVED, URGENT, WAITING, assignTicket, escalateTicket, updateTicketStatus
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/admin/templates.tsx

- Source: [app/routes/admin/templates.tsx](file:///Users/fidaali/FindoTrip/app/routes/admin/templates.tsx) (423 lines)
- Exports: AdminTemplates, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: responseTemplate.create, responseTemplate.delete, responseTemplate.findMany, responseTemplate.findUnique, responseTemplate.update, user.findUnique
- Query/form fields: category, content, intent, isActive, name, templateId, title
- Action branches/literal cases: ACCOUNT_ISSUES, APPROVAL_QUESTIONS, BUG_REPORT, FEATURE_REQUEST, PAYMENT_ISSUES, POLICY_QUESTIONS, TECHNICAL_SUPPORT, createTemplate, deleteTemplate, duplicateTemplate, updateTemplate
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api-test-simple.tsx

- Source: [app/routes/api-test-simple.tsx](file:///Users/fidaali/FindoTrip/app/routes/api-test-simple.tsx) (5 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/api-test.tsx

- Source: [app/routes/api-test.tsx](file:///Users/fidaali/FindoTrip/app/routes/api-test.tsx) (5 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/api.availability.check.tsx

- Source: [app/routes/api.availability.check.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.availability.check.tsx) (154 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: checkIn, checkOut, roomId, rooms
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/availability.server`, `~/lib/pricing.server`

## app/routes/api.availability.month.tsx

- Source: [app/routes/api.availability.month.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.availability.month.tsx) (141 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: propertyBooking.aggregate, roomAvailability.findUnique, roomType.findUnique
- Query/form fields: month, roomId, year
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`, `~/lib/pricing.server`

## app/routes/api.calendar.$roomId.tsx

- Source: [app/routes/api.calendar.$roomId.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.calendar.$roomId.tsx) (167 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: propertyBooking.findMany, roomAvailability.findUnique, roomType.findUnique
- Query/form fields: endDate, startDate
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/pricing.server`

## app/routes/api.calendar.availability.tsx

- Source: [app/routes/api.calendar.availability.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.calendar.availability.tsx) (106 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: roomAvailability.create, roomAvailability.delete, roomAvailability.findUnique, roomAvailability.update, roomType.findFirst
- Query/form fields: blockReason, dates, intent, isBlocked, maxStay, minStay, notes, price, roomTypeId
- Action branches/literal cases: delete, update
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api.calendar.update.tsx

- Source: [app/routes/api.calendar.update.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.calendar.update.tsx) (225 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: roomAvailability.upsert, roomType.findFirst
- Query/form fields: action, dates, maxStay, minStay, notes, price, reason, roomTypeId
- Action branches/literal cases: block, setMaxStay, setMinStay, setPrice, unblock
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api.chat.conversations.$id.messages.tsx

- Source: [app/routes/api.chat.conversations.$id.messages.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.conversations.$id.messages.tsx) (217 lines)
- Exports: action, loader
- Identity/guard calls: requireUserId
- Direct database calls: conversation.findUnique, user.findUnique
- Query/form fields: before, limit
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat-security.server`, `~/lib/chat.server`, `~/lib/db/db.server`, `~/lib/realtime.server`

## app/routes/api.chat.conversations.$id.tsx

- Source: [app/routes/api.chat.conversations.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.conversations.$id.tsx) (147 lines)
- Exports: action, loader
- Identity/guard calls: requireUserId
- Direct database calls: conversation.findUnique, conversation.update
- Query/form fields: before, limit
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat-security.server`, `~/lib/chat.server`, `~/lib/db/db.server`

## app/routes/api.chat.conversations.tsx

- Source: [app/routes/api.chat.conversations.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.conversations.tsx) (257 lines)
- Exports: action, loader
- Identity/guard calls: getUserId
- Direct database calls: conversation.count, user.findUnique
- Query/form fields: limit, offset, type
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat-security.server`, `~/lib/chat.server`, `~/lib/db/db.server`

## app/routes/api.chat.messages.$id.read.tsx

- Source: [app/routes/api.chat.messages.$id.read.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.messages.$id.read.tsx) (121 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: conversation.findUnique, conversation.update, message.findUnique, message.update
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat.server`, `~/lib/db/db.server`, `~/lib/middleware/rate-limit.server`

## app/routes/api.chat.messages.$id.tsx

- Source: [app/routes/api.chat.messages.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.messages.$id.tsx) (225 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: message.findUnique, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat-security.server`, `~/lib/chat.server`, `~/lib/db/db.server`

## app/routes/api.chat.online-status.$userId.tsx

- Source: [app/routes/api.chat.online-status.$userId.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.online-status.$userId.tsx) (89 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/middleware/rate-limit.server`

## app/routes/api.chat.presence.tsx

- Source: [app/routes/api.chat.presence.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.presence.tsx) (19 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: userIds
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat/presence.server`

## app/routes/api.chat.public.conversation.$id.tsx

- Source: [app/routes/api.chat.public.conversation.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.public.conversation.$id.tsx) (79 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: conversation.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/chat.server`, `~/lib/db/db.server`

## app/routes/api.chat.public.create.tsx

- Source: [app/routes/api.chat.public.create.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.public.create.tsx) (127 lines)
- Exports: action
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: conversation.create, conversation.findFirst, conversation.update, message.create, notification.create, user.create, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`, `~/lib/utils/admin.server`

## app/routes/api.chat.public.message.tsx

- Source: [app/routes/api.chat.public.message.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.public.message.tsx) (134 lines)
- Exports: action
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: conversation.findUnique, conversation.update, message.create, notification.create, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`, `~/lib/realtime.server`, `~/lib/utils/admin.server`

## app/routes/api.chat.read.tsx

- Source: [app/routes/api.chat.read.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.read.tsx) (50 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: conversation.findUnique, notification.updateMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat.server`, `~/lib/db/db.server`, `~/lib/realtime.server`

## app/routes/api.chat.search.tsx

- Source: [app/routes/api.chat.search.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.search.tsx) (83 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: conversationId, limit, q
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat.server`, `~/lib/middleware/rate-limit.server`

## app/routes/api.chat.send.tsx

- Source: [app/routes/api.chat.send.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.send.tsx) (147 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: conversation.update, message.create, user.findUnique
- Query/form fields: conversationId, files, targetUserId, text
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat.server`, `~/lib/db/db.server`, `~/lib/notifications.server`, `~/lib/realtime.server`

## app/routes/api.chat.stream.tsx

- Source: [app/routes/api.chat.stream.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.stream.tsx) (10 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/realtime.server`

## app/routes/api.chat.typing.tsx

- Source: [app/routes/api.chat.typing.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.typing.tsx) (92 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat-security.server`, `~/lib/chat.server`

## app/routes/api.chat.unread-count.tsx

- Source: [app/routes/api.chat.unread-count.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.unread-count.tsx) (38 lines)
- Exports: loader
- Identity/guard calls: getUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/api.chat.upload.tsx

- Source: [app/routes/api.chat.upload.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.chat.upload.tsx) (117 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: file
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/middleware/rate-limit.server`

## app/routes/api.currency.rates.tsx

- Source: [app/routes/api.currency.rates.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.currency.rates.tsx) (58 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: base
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/api.notifications.stream.tsx

- Source: [app/routes/api.notifications.stream.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.notifications.stream.tsx) (17 lines)
- Exports: loader
- Identity/guard calls: getUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/realtime.server`

## app/routes/api.properties.$id.rooms.tsx

- Source: [app/routes/api.properties.$id.rooms.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.properties.$id.rooms.tsx) (140 lines)
- Exports: action, loader
- Identity/guard calls: getUserId
- Direct database calls: property.findFirst, property.update, roomType.create, roomType.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api.properties.$propertyId.rooms.$roomId.tsx

- Source: [app/routes/api.properties.$propertyId.rooms.$roomId.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.properties.$propertyId.rooms.$roomId.tsx) (208 lines)
- Exports: action, loader
- Identity/guard calls: getUserId
- Direct database calls: property.findFirst, property.update, propertyBooking.count, roomType.delete, roomType.findUnique, roomType.update
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api.weather.suggestions.tsx

- Source: [app/routes/api.weather.suggestions.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.weather.suggestions.tsx) (71 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: q
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/api.wishlist-toggle.tsx

- Source: [app/routes/api.wishlist-toggle.tsx](file:///Users/fidaali/FindoTrip/app/routes/api.wishlist-toggle.tsx) (75 lines)
- Exports: ToggleWishlist, action
- Identity/guard calls: requireUserId
- Direct database calls: wishlist.create, wishlist.findFirst, wishlist.update
- Query/form fields: none detected
- Action branches/literal cases: add
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/booking.cancel.tsx

- Source: [app/routes/api/booking.cancel.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/booking.cancel.tsx) (116 lines)
- Exports: action, loader
- Identity/guard calls: requireUserId
- Direct database calls: booking.findUnique, booking.update, payment.create
- Query/form fields: bookingId, cancellationReason
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/booking.confirm.tsx

- Source: [app/routes/api/booking.confirm.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/booking.confirm.tsx) (87 lines)
- Exports: action, loader
- Identity/guard calls: requireUserId
- Direct database calls: booking.findUnique, booking.update, payment.create
- Query/form fields: bookingId, paymentAmount, paymentMethod
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/booking.create.tsx

- Source: [app/routes/api/booking.create.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/booking.create.tsx) (101 lines)
- Exports: action, loader
- Identity/guard calls: requireUserId
- Direct database calls: accommodation.findUnique, booking.create, booking.findFirst
- Query/form fields: accommodationId, checkIn, checkOut, guests, specialRequests, totalPrice
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/validations/validation.server`

## app/routes/api/chat/admin/broadcast.tsx

- Source: [app/routes/api/chat/admin/broadcast.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/chat/admin/broadcast.tsx) (159 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: auditLog.create, user.findMany, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/middleware/rate-limit.server`

## app/routes/api/chat/admin/ticket.$id.status.tsx

- Source: [app/routes/api/chat/admin/ticket.$id.status.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/chat/admin/ticket.$id.status.tsx) (185 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: auditLog.create, supportTicket.findUnique, supportTicket.update, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/middleware/rate-limit.server`

## app/routes/api/chat/admin/tickets.tsx

- Source: [app/routes/api/chat/admin/tickets.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/chat/admin/tickets.tsx) (177 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: supportTicket.count, supportTicket.findMany, user.findUnique
- Query/form fields: category, limit, offset, provider, status
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/middleware/rate-limit.server`

## app/routes/api/content/toggle-status.tsx

- Source: [app/routes/api/content/toggle-status.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/content/toggle-status.tsx) (52 lines)
- Exports: action
- Identity/guard calls: getUser
- Direct database calls: property.update, tour.update, vehicle.update
- Query/form fields: id, status, type
- Action branches/literal cases: property, tour, vehicle
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/messages.tsx

- Source: [app/routes/api/messages.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/messages.tsx) (169 lines)
- Exports: action, loader
- Identity/guard calls: requireUserId
- Direct database calls: conversation.create, conversation.findFirst, conversation.findMany, conversation.update, message.create, message.updateMany
- Query/form fields: attachments, content, intent, mode, peerId, receiverId, take
- Action branches/literal cases: mark-read, send
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/notifications.tsx

- Source: [app/routes/api/notifications.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/notifications.tsx) (32 lines)
- Exports: action, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: all, ids, intent, take
- Action branches/literal cases: mark-read
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/notifications.server`

## app/routes/api/search.accommodations.tsx

- Source: [app/routes/api/search.accommodations.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/search.accommodations.tsx) (125 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: property.findMany
- Query/form fields: adults, checkIn, checkOut, children, city, name, rooms
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/api/search.tours.tsx

- Source: [app/routes/api/search.tours.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/search.tours.tsx) (132 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: tour.findMany
- Query/form fields: date, destination, guests, type
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/api/search.vehicles.tsx

- Source: [app/routes/api/search.vehicles.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/search.vehicles.tsx) (112 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: vehicle.findMany
- Query/form fields: location, pickupDate, pickupTime, returnDate
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/api/seed-stays.tsx

- Source: [app/routes/api/seed-stays.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/seed-stays.tsx) (150 lines)
- Exports: Seed, action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: property.create, property.deleteMany, propertyOwner.create, propertyOwner.findUnique, roomType.create, roomType.deleteMany, user.upsert
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/api/support/active-ticket.tsx

- Source: [app/routes/api/support/active-ticket.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/support/active-ticket.tsx) (48 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: supportTicket.findFirst
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/support/ticket.$id.tsx

- Source: [app/routes/api/support/ticket.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/support/ticket.$id.tsx) (69 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: supportTicket.findUnique, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/support/unread-count.tsx

- Source: [app/routes/api/support/unread-count.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/support/unread-count.tsx) (20 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: supportMessage.count
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/test-vehicle-owner.tsx

- Source: [app/routes/api/test-vehicle-owner.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/test-vehicle-owner.tsx) (82 lines)
- Exports: action
- Identity/guard calls: getUserId
- Direct database calls: user.findUnique, vehicleOwner.create, vehicleOwner.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/test.tsx

- Source: [app/routes/api/test.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/test.tsx) (5 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/api/upload-document.tsx

- Source: [app/routes/api/upload-document.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/upload-document.tsx) (198 lines)
- Exports: action, getDocumentRequirements
- Identity/guard calls: getUserId
- Direct database calls: document.create, serviceRequest.create, user.findUnique
- Query/form fields: documentType, file, relatedId, relatedType
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/api/upload-review-photo.tsx

- Source: [app/routes/api/upload-review-photo.tsx](file:///Users/fidaali/FindoTrip/app/routes/api/upload-review-photo.tsx) (37 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: file
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/auth.facebook.callback.tsx

- Source: [app/routes/auth.facebook.callback.tsx](file:///Users/fidaali/FindoTrip/app/routes/auth.facebook.callback.tsx) (22 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth-strategies.server`, `~/lib/auth/auth.server`

## app/routes/auth.facebook.tsx

- Source: [app/routes/auth.facebook.tsx](file:///Users/fidaali/FindoTrip/app/routes/auth.facebook.tsx) (15 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth-strategies.server`

## app/routes/auth.google.callback.tsx

- Source: [app/routes/auth.google.callback.tsx](file:///Users/fidaali/FindoTrip/app/routes/auth.google.callback.tsx) (22 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth-strategies.server`, `~/lib/auth/auth.server`

## app/routes/auth.google.tsx

- Source: [app/routes/auth.google.tsx](file:///Users/fidaali/FindoTrip/app/routes/auth.google.tsx) (15 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth-strategies.server`

## app/routes/blogs/$id.jsx

- Source: [app/routes/blogs/$id.jsx](file:///Users/fidaali/FindoTrip/app/routes/blogs/$id.jsx) (141 lines)
- Exports: BlogDetails
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/layout/navigation/NavBar`

## app/routes/blogs/index.jsx

- Source: [app/routes/blogs/index.jsx](file:///Users/fidaali/FindoTrip/app/routes/blogs/index.jsx) (17 lines)
- Exports: Room
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/features/blog/AddPage`, `~/components/features/blog/BlogSection`, `~/components/features/blog/Landing`, `~/components/layout/Footer`

## app/routes/book.confirmation.$id.tsx

- Source: [app/routes/book.confirmation.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/book.confirmation.$id.tsx) (722 lines)
- Exports: BookingConfirmation, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.findFirst, propertyBooking.findUnique, tourBooking.findUnique, vehicleBooking.findUnique
- Query/form fields: type
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/separator`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/book.payment.$id.tsx

- Source: [app/routes/book.payment.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/book.payment.$id.tsx) (1577 lines)
- Exports: PaymentPage, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: commission.create, commission.findFirst, notification.createMany, payment.create, payment.findFirst, payment.update, property.update, propertyBooking.findUnique, propertyBooking.update, propertyOwner.update, tour.update, tourBooking.findUnique, tourBooking.update, tourGuide.update, unavailableDate.create, unavailableDate.findFirst, user.findMany, user.findUnique, vehicle.update, vehicleBooking.findUnique, vehicleBooking.update, vehicleOwner.update
- Query/form fields: bankProofUrl, billingAddress, billingCity, billingCountry, billingPostalCode, bookingType, cardNumber, cardholderName, cvv, expiryDate, intent, paymentMethod, type
- Action branches/literal cases: bank_transfer, jazzcash, processPayment, startPayment, stripe
- Local dependencies: `~/components/ui/alert`, `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/separator`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/email/email.server`, `~/lib/notifications.server`, `~/lib/realtime.server`

## app/routes/book.property.$id.tsx

- Source: [app/routes/book.property.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/book.property.$id.tsx) (1134 lines)
- Exports: PropertyBooking, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.create, property.findUnique, propertyBooking.create, propertyBooking.findMany, roomType.findUnique
- Query/form fields: adults, checkIn, checkOut, children, cleaningFee, guestEmail, guestName, guestPhone, guests, intent, roomId, roomRate, roomTypeId, serviceFee, specialRequests, taxAmount, totalAmount, totalRoomCost
- Action branches/literal cases: createBooking
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/calendar`, `~/components/ui/card`, `~/components/ui/date-picker`, `~/components/ui/input`, `~/components/ui/label`, `~/lib/auth/auth.server`, `~/lib/availability.server`, `~/lib/db/db.server`, `~/lib/email/email.server`, `~/lib/notifications.server`, `~/lib/pricing.server`, `~/lib/realtime.server`, `~/lib/utils/calendar.server`, `~/lib/utils/commission.server`

## app/routes/book.stay.id.tsx

- Source: [app/routes/book.stay.id.tsx](file:///Users/fidaali/FindoTrip/app/routes/book.stay.id.tsx) (195 lines)
- Exports: BookStay, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: accommodation.findUnique
- Query/form fields: checkIn, checkOut, guests, specialRequests
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/book.tour.$id.tsx

- Source: [app/routes/book.tour.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/book.tour.$id.tsx) (1099 lines)
- Exports: TourBooking, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.create, tour.findUnique, tourBooking.create, tourBooking.findMany, tourBooking.update, unavailableDate.findMany
- Query/form fields: accessibilityNeeds, adults, children, dietaryRequirements, intent, language, leadTravelerEmail, leadTravelerName, leadTravelerPhone, meetingPoint, meetingTime, participantAges, participantNames, participants, paymentMethod, specialRequests, timeSlot, tourDate
- Action branches/literal cases: checkAvailability, createBooking
- Local dependencies: `~/components/ui/alert`, `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/separator`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/email/email.server`, `~/lib/notifications.server`, `~/lib/realtime.server`, `~/lib/utils/calendar.server`, `~/lib/utils/commission.server`

## app/routes/book.vehicle.$id.tsx

- Source: [app/routes/book.vehicle.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/book.vehicle.$id.tsx) (643 lines)
- Exports: VehicleBookingPage, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.create, unavailableDate.create, user.findUnique, vehicle.findUnique, vehicleBooking.create
- Query/form fields: driverSelected, endDate, insuranceSelected, intent, paymentMethod, pickupLocation, startDate
- Action branches/literal cases: book
- Local dependencies: `~/components/ui/alert`, `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/separator`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/notifications.server`

## app/routes/booking.$id.review.tsx

- Source: [app/routes/booking.$id.review.tsx](file:///Users/fidaali/FindoTrip/app/routes/booking.$id.review.tsx) (568 lines)
- Exports: ReviewPage, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: propertyBooking.findUnique, review.create, review.findFirst, reviewRequest.findFirst, tourBooking.findUnique, vehicleBooking.findUnique
- Query/form fields: cleanliness, comment, communication, location, rating, value, wouldRecommend
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/ratings.server`

## app/routes/booking.guest-details.tsx

- Source: [app/routes/booking.guest-details.tsx](file:///Users/fidaali/FindoTrip/app/routes/booking.guest-details.tsx) (428 lines)
- Exports: GuestDetails, action, loader
- Identity/guard calls: getUser, requireUserId
- Direct database calls: accommodation.findUnique, booking.create, user.findUnique
- Query/form fields: accommodationId, arrivalTime, checkIn, checkOut, guestEmail, guestName, guestPhone, guests, specialRequests
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/cancellation-policy.tsx

- Source: [app/routes/cancellation-policy.tsx](file:///Users/fidaali/FindoTrip/app/routes/cancellation-policy.tsx) (226 lines)
- Exports: CancellationPolicy, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/car_rentals/index.jsx

- Source: [app/routes/car_rentals/index.jsx](file:///Users/fidaali/FindoTrip/app/routes/car_rentals/index.jsx) (9 lines)
- Exports: CarRentalsRedirect, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/careers.tsx

- Source: [app/routes/careers.tsx](file:///Users/fidaali/FindoTrip/app/routes/careers.tsx) (336 lines)
- Exports: Careers, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/chat-conversation.tsx

- Source: [app/routes/chat-conversation.tsx](file:///Users/fidaali/FindoTrip/app/routes/chat-conversation.tsx) (92 lines)
- Exports: loader
- Identity/guard calls: requireUserId
- Direct database calls: message.findMany, user.findMany
- Query/form fields: conversationId, targetUserId
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat.server`, `~/lib/db/db.server`

## app/routes/chat-conversations.tsx

- Source: [app/routes/chat-conversations.tsx](file:///Users/fidaali/FindoTrip/app/routes/chat-conversations.tsx) (95 lines)
- Exports: loader
- Identity/guard calls: getUserId
- Direct database calls: conversation.findMany, user.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/chat-send.tsx

- Source: [app/routes/chat-send.tsx](file:///Users/fidaali/FindoTrip/app/routes/chat-send.tsx) (134 lines)
- Exports: action
- Identity/guard calls: requireUserId
- Direct database calls: conversation.update, message.create, user.findUnique
- Query/form fields: conversationId, files, targetUserId, text
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/chat.server`, `~/lib/db/db.server`, `~/lib/notifications.server`, `~/lib/realtime.server`

## app/routes/contact.tsx

- Source: [app/routes/contact.tsx](file:///Users/fidaali/FindoTrip/app/routes/contact.tsx) (222 lines)
- Exports: Contact, action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: category, email, message, name, subject
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`

## app/routes/cookies.tsx

- Source: [app/routes/cookies.tsx](file:///Users/fidaali/FindoTrip/app/routes/cookies.tsx) (183 lines)
- Exports: Cookies, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/currency.tsx

- Source: [app/routes/currency.tsx](file:///Users/fidaali/FindoTrip/app/routes/currency.tsx) (326 lines)
- Exports: CurrencyPage, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`

## app/routes/dashboard._index.tsx

- Source: [app/routes/dashboard._index.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard._index.tsx) (446 lines)
- Exports: DashboardIndex, loader
- Identity/guard calls: requireUserId
- Direct database calls: propertyBooking.findMany, review.count, tourBooking.findMany, user.findUnique, vehicleBooking.findMany, wishlist.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.admin.tsx

- Source: [app/routes/dashboard.admin.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.admin.tsx) (359 lines)
- Exports: AdminDashboard, loader
- Identity/guard calls: requireAdmin
- Direct database calls: conversation.count, conversation.findMany, property.count, propertyBooking.aggregate, propertyBooking.count, propertyBooking.findMany, tour.count, tourBooking.count, user.count, user.findMany, vehicle.count, vehicleBooking.count
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/middleware`, `~/lib/db/db.server`

## app/routes/dashboard.bookings.$id.tsx

- Source: [app/routes/dashboard.bookings.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.bookings.$id.tsx) (668 lines)
- Exports: BookingDetails, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.findFirst, propertyBooking.findUnique, tourBooking.findUnique, vehicleBooking.findUnique
- Query/form fields: type
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/separator`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.bookings.tsx

- Source: [app/routes/dashboard.bookings.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.bookings.tsx) (664 lines)
- Exports: MyBookings, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.findMany, propertyBooking.findMany, tourBooking.findMany, vehicleBooking.findMany
- Query/form fields: bookingId, bookingType, intent
- Action branches/literal cases: cancel
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/utils/bookings.server`

## app/routes/dashboard.content-manager.tsx

- Source: [app/routes/dashboard.content-manager.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.content-manager.tsx) (411 lines)
- Exports: ContentManagerDashboard, loader
- Identity/guard calls: getUser
- Direct database calls: property.count, property.findMany, tour.count, tour.findMany, user.count, vehicle.count, vehicle.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/tabs`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.favorites.tsx

- Source: [app/routes/dashboard.favorites.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.favorites.tsx) (432 lines)
- Exports: Favorites, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findMany, tour.findMany, vehicle.findMany, wishlist.create, wishlist.findFirst, wishlist.findMany, wishlist.update
- Query/form fields: intent, serviceId, serviceType
- Action branches/literal cases: add, remove
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.guide._index.tsx

- Source: [app/routes/dashboard.guide._index.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.guide._index.tsx) (640 lines)
- Exports: TourGuideDashboard, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: commission.findMany, notification.createMany, tour.create, tour.findMany, tourBooking.findMany, tourGuide.findUnique, user.findMany, user.findUnique
- Query/form fields: city, country, description, duration, highlights, maxGroupSize, pricePerPerson, submitted, title
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.guide.bookings.tsx

- Source: [app/routes/dashboard.guide.bookings.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.guide.bookings.tsx) (371 lines)
- Exports: TourGuideBookings, loader
- Identity/guard calls: requireUserId
- Direct database calls: tourBooking.findMany, tourGuide.findUnique, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: CANCELLED, COMPLETED, CONFIRMED, PENDING
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.guide.profile.tsx

- Source: [app/routes/dashboard.guide.profile.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.guide.profile.tsx) (354 lines)
- Exports: TourGuideProfile, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: tourGuide.findUnique, tourGuide.upsert, user.findUnique
- Query/form fields: bio, email, emergencyContact, emergencyPhone, experience, firstName, languages, lastName, licenseExpiry, licenseNumber, phone
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.guide.reviews.tsx

- Source: [app/routes/dashboard.guide.reviews.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.guide.reviews.tsx) (208 lines)
- Exports: TourGuideReviews, loader
- Identity/guard calls: requireUserId
- Direct database calls: review.findMany, tourGuide.findUnique, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.guide.tsx

- Source: [app/routes/dashboard.guide.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.guide.tsx) (177 lines)
- Exports: TourGuideLayout, loader
- Identity/guard calls: requireUserId
- Direct database calls: commission.findMany, tour.findMany, tourBooking.findMany, tourGuide.findUnique, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.messages.tsx

- Source: [app/routes/dashboard.messages.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.messages.tsx) (206 lines)
- Exports: MessagesDashboard, loader
- Identity/guard calls: requireUserId
- Direct database calls: conversation.findMany, user.findMany, user.findUnique
- Query/form fields: peerId
- Action branches/literal cases: none detected
- Local dependencies: `~/components/chat/ChatContainer`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.overview.tsx

- Source: [app/routes/dashboard.overview.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.overview.tsx) (26 lines)
- Exports: DashboardOverview, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/dashboard.profile.tsx

- Source: [app/routes/dashboard.profile.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.profile.tsx) (917 lines)
- Exports: ProfileSettings, action, loader
- Identity/guard calls: getUser, requireUserId
- Direct database calls: customerProfile.findUnique, customerProfile.upsert, user.findUnique, user.update
- Query/form fields: avatar, city, confirmDelete, confirmPassword, country, currentPassword, emailNotifications, intent, marketingEmails, name, newPassword, password, phone, smsNotifications, updated
- Action branches/literal cases: change-password, delete-account, update-avatar, update-preferences, update-profile
- Local dependencies: `~/components/ui/button`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.inventory.$roomTypeId.tsx

- Source: [app/routes/dashboard.provider.inventory.$roomTypeId.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.inventory.$roomTypeId.tsx) (212 lines)
- Exports: RoomInventory, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: propertyOwner.findUnique, roomInventoryDaily.create, roomInventoryDaily.findFirst, roomInventoryDaily.findMany, roomInventoryDaily.update, roomType.findUnique, user.findUnique
- Query/form fields: available, date, endDate, intent, note, startDate
- Action branches/literal cases: bulkSetInventory, setInventory
- Local dependencies: `~/components/ui/calendar`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.properties.$id.edit.tsx

- Source: [app/routes/dashboard.provider.properties.$id.edit.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.properties.$id.edit.tsx) (610 lines)
- Exports: EditProperty, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findUnique, property.update, propertyOwner.create, propertyOwner.findUnique, user.findUnique
- Query/form fields: accessibility, advanceNotice, amenities, available, basePrice, bathrooms, bedrooms, beds, cleaningFee, houseRules, imageUrl, images, instantBook, intent, latitude, longitude, mainImage, maxGuests, maxStay, minStay, monthlyDiscount, propertyFacilities, safetyFeatures, selfCheckIn, service, starRating, taxRate, weekendPricing, weeklyDiscount
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.properties.$id.rooms.$roomId.availability.tsx

- Source: [app/routes/dashboard.provider.properties.$id.rooms.$roomId.availability.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.properties.$id.rooms.$roomId.availability.tsx) (431 lines)
- Exports: RoomAvailability, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findFirst, propertyBooking.findMany, roomAvailability.findMany, roomType.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/calendar/BulkEditModal`, `~/components/calendar/DateEditModal`, `~/components/calendar/RoomCalendar`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.properties.$id.rooms.$roomId.edit.tsx

- Source: [app/routes/dashboard.provider.properties.$id.rooms.$roomId.edit.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.properties.$id.rooms.$roomId.edit.tsx) (777 lines)
- Exports: EditRoomType, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findFirst, property.update, roomType.delete, roomType.findUnique, roomType.update
- Query/form fields: adults, amenities, available, basePrice, bedConfiguration, bedType, children, currency, description, discountPercent, features, floor, images, intent, maxOccupancy, name, numberOfBeds, petsAllowed, roomSize, roomSizeUnit, smokingAllowed, specialOffer, totalUnits, view, weekendPrice
- Action branches/literal cases: delete, update
- Local dependencies: `~/components/ui/button`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.properties.$id.rooms.new.tsx

- Source: [app/routes/dashboard.provider.properties.$id.rooms.new.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.properties.$id.rooms.new.tsx) (787 lines)
- Exports: NewRoomType, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findFirst, property.update, roomType.create
- Query/form fields: adults, amenities, basePrice, bedConfiguration, bedType, children, currency, description, discountPercent, features, floor, images, maxOccupancy, name, numberOfBeds, petsAllowed, roomSize, roomSizeUnit, smokingAllowed, specialOffer, totalUnits, view, weekendPrice
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.properties.$id.rooms.tsx

- Source: [app/routes/dashboard.provider.properties.$id.rooms.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.properties.$id.rooms.tsx) (360 lines)
- Exports: PropertyRoomsManagement, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findFirst, propertyBooking.count, roomType.findMany
- Query/form fields: created
- Action branches/literal cases: none detected
- Local dependencies: `~/components/property/RoomManagement`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.revenue.tsx

- Source: [app/routes/dashboard.provider.revenue.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.revenue.tsx) (657 lines)
- Exports: RevenueDashboard, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: commission.findFirst, commission.findMany, commission.update, commission.updateMany, payment.findMany, payout.create, propertyBooking.findMany, propertyOwner.findUnique
- Query/form fields: commissionId, intent, paymentMethod, transactionId
- Action branches/literal cases: pay-all-pending, pay-commission
- Local dependencies: `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.reviews.tsx

- Source: [app/routes/dashboard.provider.reviews.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.reviews.tsx) (151 lines)
- Exports: ProviderReviews, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findMany, review.findMany, tour.findMany, user.findUnique, vehicle.findMany
- Query/form fields: intent, ownerResponse, reason, reviewId
- Action branches/literal cases: flag, reply
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/reviews.server`

## app/routes/dashboard.provider.rooms.tsx

- Source: [app/routes/dashboard.provider.rooms.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.rooms.tsx) (231 lines)
- Exports: ProviderRooms, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findMany, property.findUnique, propertyOwner.findUnique, roomType.create, roomType.delete, roomType.findMany, roomType.findUnique, roomType.update, user.findUnique
- Query/form fields: amenities, basePrice, bedType, beds, description, id, imageUrl, intent, inventory, maxGuests, name, propertyId
- Action branches/literal cases: create, delete, toggle, update
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.provider.tsx

- Source: [app/routes/dashboard.provider.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.provider.tsx) (1362 lines)
- Exports: ProviderDashboard, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: commission.findMany, notification.create, notification.createMany, property.create, property.findMany, propertyBooking.findMany, propertyBooking.findUnique, propertyBooking.update, propertyOwner.create, propertyOwner.findUnique, user.findMany, user.findUnique, user.update
- Query/form fields: accessibility, address, avatar, bookingId, city, country, created, description, houseRules, imageUrl, intent, latitude, longitude, mainImage, name, postalCode, propertyFacilities, reason, safetyFeatures, starRating, state, submitted, type
- Action branches/literal cases: confirm-booking, create, reject-booking, update-avatar
- Local dependencies: `~/components/chat/ChatButton`, `~/components/support/SupportButton`, `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.responsive.tsx

- Source: [app/routes/dashboard.responsive.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.responsive.tsx) (0 lines)
- Exports: no named exports detected
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/dashboard.reviews.tsx

- Source: [app/routes/dashboard.reviews.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.reviews.tsx) (374 lines)
- Exports: Reviews, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: bookingId, intent, reviewId, success
- Action branches/literal cases: delete-review
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/reviews.server`

## app/routes/dashboard.settings.appearance.tsx

- Source: [app/routes/dashboard.settings.appearance.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.settings.appearance.tsx) (269 lines)
- Exports: AppearanceSettings, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique, user.update
- Query/form fields: animationsEnabled, compactMode, fontSize, intent, sidebarCollapsed
- Action branches/literal cases: updateAppearance
- Local dependencies: `~/components/ui/button`, `~/components/ui/checkbox`, `~/components/ui/label`, `~/components/ui/select`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.settings.chat.tsx

- Source: [app/routes/dashboard.settings.chat.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.settings.chat.tsx) (453 lines)
- Exports: ChatSettings, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique, user.update
- Query/form fields: allowFileSharing, allowMessageForwarding, allowMessagesFromCustomers, allowMessagesFromProviders, autoDownloadMedia, autoRespondWhenOffline, fontSize, intent, messagePreview, notificationsEnabled, showOnlineStatus, showReadReceipts, showTypingIndicators, soundEnabled
- Action branches/literal cases: updateChatSettings, updatePrivacySettings
- Local dependencies: `~/components/ui/button`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.settings.tsx

- Source: [app/routes/dashboard.settings.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.settings.tsx) (103 lines)
- Exports: DashboardSettings, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.tsx

- Source: [app/routes/dashboard.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.tsx) (586 lines)
- Exports: Dashboard, loader
- Identity/guard calls: requireUserId
- Direct database calls: propertyBooking.findMany, review.count, tourBooking.findMany, user.findUnique, vehicleBooking.findMany, wishlist.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard.vehicle-owner.tsx

- Source: [app/routes/dashboard.vehicle-owner.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard.vehicle-owner.tsx) (876 lines)
- Exports: VehicleOwnerDashboard, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: commission.findMany, notification.createMany, user.findMany, user.findUnique, user.update, vehicle.create, vehicle.findMany, vehicleBooking.findMany, vehicleOwner.create, vehicleOwner.findUnique
- Query/form fields: avatar, basePrice, city, country, description, intent, name, seats, submitted, type
- Action branches/literal cases: update-avatar
- Local dependencies: `~/components/support/SupportButton`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard/messages.tsx

- Source: [app/routes/dashboard/messages.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard/messages.tsx) (128 lines)
- Exports: CustomerMessages, loader
- Identity/guard calls: requireUserId
- Direct database calls: conversation.findMany, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/chat/ChatContainer`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard/provider.reviews.tsx

- Source: [app/routes/dashboard/provider.reviews.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard/provider.reviews.tsx) (150 lines)
- Exports: ProviderReviews, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: property.findMany, review.findMany, tour.findMany, user.findUnique, vehicle.findMany
- Query/form fields: intent, ownerResponse, reason, reviewId
- Action branches/literal cases: flag, reply
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/reviews.server`

## app/routes/dashboard/reviews.tsx

- Source: [app/routes/dashboard/reviews.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard/reviews.tsx) (318 lines)
- Exports: ReviewsDashboard, loader
- Identity/guard calls: requireUserId
- Direct database calls: review.aggregate, review.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/review-requests.server`

## app/routes/dashboard/settings.privacy.tsx

- Source: [app/routes/dashboard/settings.privacy.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard/settings.privacy.tsx) (401 lines)
- Exports: PrivacySettings, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique, user.update, userBlock.create, userBlock.delete, userBlock.findMany, userBlock.findUnique
- Query/form fields: action, allowFileSharing, allowMessageForwarding, allowMessagesFromCustomers, allowMessagesFromProviders, autoRespondWhenOffline, reason, showOnlineStatus, showReadReceipts, showTypingIndicators, targetUserId
- Action branches/literal cases: blockUser, unblockUser, updateSettings
- Local dependencies: `~/components/ui/button`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard/settings/privacy.tsx

- Source: [app/routes/dashboard/settings/privacy.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard/settings/privacy.tsx) (594 lines)
- Exports: PrivacySettings, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: supportMessage.deleteMany, supportTicket.deleteMany, user.findUnique, user.update, userBlock.create, userBlock.deleteMany, userBlock.findFirst, userBlock.findMany
- Query/form fields: allowCustomerMessages, allowMessageForwarding, allowProviderMessages, autoRespondMessage, autoRespondWhenOffline, blockedUserId, confirmDelete, intent, password, reason, showOnlineStatus, showReadReceipts
- Action branches/literal cases: blockUser, deleteData, exportData, unblockUser, updatePrivacySettings
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard/support.tsx

- Source: [app/routes/dashboard/support.tsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard/support.tsx) (449 lines)
- Exports: ProviderSupport, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: supportMessage.count, supportMessage.create, supportTicket.create, supportTicket.findMany, supportTicket.findUnique, supportTicket.update
- Query/form fields: category, content, description, intent, priority, search, status, templateId, ticketId, title
- Action branches/literal cases: CLOSED, ESCALATED, HIGH, IN_PROGRESS, LOW, NEW, NORMAL, RESOLVED, URGENT, WAITING, createTicket, sendMessage
- Local dependencies: `~/components/support/SupportChat`, `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/components/ui/select`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/dashboard/user/index.jsx

- Source: [app/routes/dashboard/user/index.jsx](file:///Users/fidaali/FindoTrip/app/routes/dashboard/user/index.jsx) (272 lines)
- Exports: UserDashboard
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/layout/navigation/NavBar`

## app/routes/emergency.tsx

- Source: [app/routes/emergency.tsx](file:///Users/fidaali/FindoTrip/app/routes/emergency.tsx) (206 lines)
- Exports: Emergency, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/feedback.tsx

- Source: [app/routes/feedback.tsx](file:///Users/fidaali/FindoTrip/app/routes/feedback.tsx) (192 lines)
- Exports: Feedback, action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: category, email, feedback, name, rating
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`

## app/routes/forgot-password.tsx

- Source: [app/routes/forgot-password.tsx](file:///Users/fidaali/FindoTrip/app/routes/forgot-password.tsx) (166 lines)
- Exports: ForgotPassword, action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: email
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/email/email.server`

## app/routes/guides.tsx

- Source: [app/routes/guides.tsx](file:///Users/fidaali/FindoTrip/app/routes/guides.tsx) (155 lines)
- Exports: Guides, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/help.tsx

- Source: [app/routes/help.tsx](file:///Users/fidaali/FindoTrip/app/routes/help.tsx) (451 lines)
- Exports: HelpPage, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`

## app/routes/help/chat-safety.tsx

- Source: [app/routes/help/chat-safety.tsx](file:///Users/fidaali/FindoTrip/app/routes/help/chat-safety.tsx) (417 lines)
- Exports: ChatSafety, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/badge`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/insurance.tsx

- Source: [app/routes/insurance.tsx](file:///Users/fidaali/FindoTrip/app/routes/insurance.tsx) (219 lines)
- Exports: Insurance, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/investors.tsx

- Source: [app/routes/investors.tsx](file:///Users/fidaali/FindoTrip/app/routes/investors.tsx) (199 lines)
- Exports: Investors, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/languages.tsx

- Source: [app/routes/languages.tsx](file:///Users/fidaali/FindoTrip/app/routes/languages.tsx) (151 lines)
- Exports: Languages, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/login.tsx

- Source: [app/routes/login.tsx](file:///Users/fidaali/FindoTrip/app/routes/login.tsx) (312 lines)
- Exports: Login, action, loader
- Identity/guard calls: getUser
- Direct database calls: none detected; may delegate to services
- Query/form fields: email, password, redirectTo
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/lib/auth/auth.server`

## app/routes/logout-now.tsx

- Source: [app/routes/logout-now.tsx](file:///Users/fidaali/FindoTrip/app/routes/logout-now.tsx) (60 lines)
- Exports: LogoutNow, action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/logout.tsx

- Source: [app/routes/logout.tsx](file:///Users/fidaali/FindoTrip/app/routes/logout.tsx) (10 lines)
- Exports: action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/offline.tsx

- Source: [app/routes/offline.tsx](file:///Users/fidaali/FindoTrip/app/routes/offline.tsx) (112 lines)
- Exports: Offline, loader, meta
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/common/SEOHead`

## app/routes/onboarding.property-owner.tsx

- Source: [app/routes/onboarding.property-owner.tsx](file:///Users/fidaali/FindoTrip/app/routes/onboarding.property-owner.tsx) (617 lines)
- Exports: PropertyOwnerOnboarding, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: document.createMany, notification.createMany, propertyOwner.upsert, user.findMany, user.findUnique, user.update
- Query/form fields: accountNumber, bankName, businessAddress, businessCity, businessCountry, businessEmail, businessLicense, businessName, businessPhone, businessPostalCode, businessState, businessType, routingNumber, taxId
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/onboarding.tour-guide.tsx

- Source: [app/routes/onboarding.tour-guide.tsx](file:///Users/fidaali/FindoTrip/app/routes/onboarding.tour-guide.tsx) (738 lines)
- Exports: TourGuideOnboarding, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: document.createMany, notification.createMany, tour.update, tourGuide.create, user.findMany, user.findUnique, user.update
- Query/form fields: accountNumber, advanceBooking, availableDays, bankName, bio, city, country, dateOfBirth, firstName, guideLicense, languages, lastName, licenseExpiry, maxGroupSize, minGroupSize, nationality, pricePerGroup, pricePerHour, routingNumber, specializations, workingHours, yearsOfExperience
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/onboarding.vehicle-owner.tsx

- Source: [app/routes/onboarding.vehicle-owner.tsx](file:///Users/fidaali/FindoTrip/app/routes/onboarding.vehicle-owner.tsx) (646 lines)
- Exports: VehicleOwnerOnboarding, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: document.createMany, notification.createMany, user.findMany, user.findUnique, user.update, vehicleOwner.create
- Query/form fields: accountNumber, bankName, businessAddress, businessCity, businessCountry, businessEmail, businessName, businessPhone, businessState, businessType, drivingExperience, insurancePolicy, insuranceProvider, languages, licenseNumber, routingNumber, transportLicense
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/partners.tsx

- Source: [app/routes/partners.tsx](file:///Users/fidaali/FindoTrip/app/routes/partners.tsx) (241 lines)
- Exports: Partners, action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: company, email, message, name, partnershipType
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`

## app/routes/payment.jazzcash.$id.tsx

- Source: [app/routes/payment.jazzcash.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/payment.jazzcash.$id.tsx) (25 lines)
- Exports: JazzCashRedirect, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.updateMany
- Query/form fields: type
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/payment.stripe.$id.tsx

- Source: [app/routes/payment.stripe.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/payment.stripe.$id.tsx) (23 lines)
- Exports: StripeRedirect, loader
- Identity/guard calls: requireUserId
- Direct database calls: payment.updateMany
- Query/form fields: type
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/payment.tsx

- Source: [app/routes/payment.tsx](file:///Users/fidaali/FindoTrip/app/routes/payment.tsx) (19 lines)
- Exports: PaymentRedirect, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: bookingId, type
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/press.tsx

- Source: [app/routes/press.tsx](file:///Users/fidaali/FindoTrip/app/routes/press.tsx) (220 lines)
- Exports: Press, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/privacy.tsx

- Source: [app/routes/privacy.tsx](file:///Users/fidaali/FindoTrip/app/routes/privacy.tsx) (201 lines)
- Exports: Privacy, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/profile.tsx

- Source: [app/routes/profile.tsx](file:///Users/fidaali/FindoTrip/app/routes/profile.tsx) (475 lines)
- Exports: Profile, action, loader
- Identity/guard calls: getUser, requireUserId
- Direct database calls: customerProfile.findUnique, customerProfile.upsert, user.update
- Query/form fields: avatarUrl, city, country, file, intent, name, phone, updated
- Action branches/literal cases: update-avatar, update-profile
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/property-owner/analytics/chat.tsx

- Source: [app/routes/property-owner/analytics/chat.tsx](file:///Users/fidaali/FindoTrip/app/routes/property-owner/analytics/chat.tsx) (380 lines)
- Exports: PropertyOwnerChatAnalytics, loader
- Identity/guard calls: requireUserId
- Direct database calls: user.findUnique
- Query/form fields: period
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/badge`, `~/components/ui/card`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/utils/chat-analytics.server`

## app/routes/property-owner/analytics/reviews.tsx

- Source: [app/routes/property-owner/analytics/reviews.tsx](file:///Users/fidaali/FindoTrip/app/routes/property-owner/analytics/reviews.tsx) (503 lines)
- Exports: ReviewsAnalytics, loader
- Identity/guard calls: requireUserId
- Direct database calls: review.findMany, user.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/ratings.server`

## app/routes/property.$id.tsx

- Source: [app/routes/property.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/property.$id.tsx) (3 lines)
- Exports: no named exports detected
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/refund-policy.tsx

- Source: [app/routes/refund-policy.tsx](file:///Users/fidaali/FindoTrip/app/routes/refund-policy.tsx) (185 lines)
- Exports: RefundPolicy, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/register.customer.tsx

- Source: [app/routes/register.customer.tsx](file:///Users/fidaali/FindoTrip/app/routes/register.customer.tsx) (403 lines)
- Exports: CustomerOnboarding, action, loader, meta
- Identity/guard calls: getUserId
- Direct database calls: customerProfile.create, user.findUnique, user.update
- Query/form fields: budgetRange, city, country, dateOfBirth, dietaryRestrictions, firstName, gender, interests, lastName, nationality, travelStyle
- Action branches/literal cases: none detected
- Local dependencies: `~/components/common/SEOHead`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/register.property-owner.tsx

- Source: [app/routes/register.property-owner.tsx](file:///Users/fidaali/FindoTrip/app/routes/register.property-owner.tsx) (500 lines)
- Exports: PropertyOwnerOnboarding, action, loader, meta
- Identity/guard calls: getUserId
- Direct database calls: propertyOwner.create, serviceRequest.create, user.findUnique, user.update
- Query/form fields: accountNumber, bankName, businessAddress, businessCity, businessCountry, businessEmail, businessLicense, businessName, businessPhone, businessPostalCode, businessState, businessType, routingNumber, taxId
- Action branches/literal cases: none detected
- Local dependencies: `~/components/common/SEOHead`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/register.tour-guide.tsx

- Source: [app/routes/register.tour-guide.tsx](file:///Users/fidaali/FindoTrip/app/routes/register.tour-guide.tsx) (724 lines)
- Exports: TourGuideOnboarding, action, loader, meta
- Identity/guard calls: getUserId
- Direct database calls: serviceRequest.create, tourGuide.create, user.findUnique, user.update
- Query/form fields: accountNumber, availableDays, bankName, businessEmail, businessPhone, certifications, dateOfBirth, firstName, guideLicense, languages, lastName, licenseExpiry, maxGroupSize, nationality, pricePerGroup, pricePerPerson, routingNumber, serviceAreas, specializations, workingHours, yearsOfExperience
- Action branches/literal cases: none detected
- Local dependencies: `~/components/common/SEOHead`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/register.tsx

- Source: [app/routes/register.tsx](file:///Users/fidaali/FindoTrip/app/routes/register.tsx) (721 lines)
- Exports: Register, action, loader
- Identity/guard calls: getUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: email, name, password, phone, redirectTo, role, terms
- Action branches/literal cases: none detected
- Local dependencies: `~/components/legal/PrivacyContent`, `~/components/legal/TermsContent`, `~/components/ui/button`, `~/components/ui/checkbox`, `~/components/ui/input`, `~/components/ui/label`, `~/lib/auth/auth.server`, `~/lib/email/email.server`

## app/routes/register.vehicle-owner.tsx

- Source: [app/routes/register.vehicle-owner.tsx](file:///Users/fidaali/FindoTrip/app/routes/register.vehicle-owner.tsx) (769 lines)
- Exports: VehicleOwnerOnboarding, action, loader, meta
- Identity/guard calls: getUserId
- Direct database calls: notification.create, user.findUnique, user.update, vehicleOwner.create
- Query/form fields: accountNumber, bankName, businessAddress, businessCity, businessCountry, businessEmail, businessLicense, businessName, businessPhone, businessState, businessType, drivingExperience, drivingLicense, insuranceExpiry, insurancePolicy, insuranceProvider, languages, licenseExpiry, routingNumber, serviceAreas, transportLicense, vehicleTypes
- Action branches/literal cases: none detected
- Local dependencies: `~/components/common/SEOHead`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/report.tsx

- Source: [app/routes/report.tsx](file:///Users/fidaali/FindoTrip/app/routes/report.tsx) (333 lines)
- Exports: ReportPage, action, loader
- Identity/guard calls: getUser
- Direct database calls: supportMessage.create, supportTicket.create
- Query/form fields: category, description, email, name, priority, subject
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/components/ui/label`, `~/components/ui/select`, `~/components/ui/textarea`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/reset-password.tsx

- Source: [app/routes/reset-password.tsx](file:///Users/fidaali/FindoTrip/app/routes/reset-password.tsx) (288 lines)
- Exports: ResetPassword, action, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: confirmPassword, password, token
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/reviews/new.tsx

- Source: [app/routes/reviews/new.tsx](file:///Users/fidaali/FindoTrip/app/routes/reviews/new.tsx) (128 lines)
- Exports: NewReview, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: propertyBooking.findFirst, tourBooking.findFirst, vehicleBooking.findFirst
- Query/form fields: bookingId, bookingType, comment, images, intent, rating, serviceId, serviceType, title, type
- Action branches/literal cases: none detected
- Local dependencies: `~/components/reviews/UniversalReviewForm`, `~/lib/auth/auth.server`, `~/lib/db/db.server`, `~/lib/reviews.server`

## app/routes/robots[.]txt.tsx

- Source: [app/routes/robots[.]txt.tsx](file:///Users/fidaali/FindoTrip/app/routes/robots[.]txt.tsx) (66 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/rooms/$id.jsx

- Source: [app/routes/rooms/$id.jsx](file:///Users/fidaali/FindoTrip/app/routes/rooms/$id.jsx) (156 lines)
- Exports: RoomDetail
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/layout/navigation/NavBar`

## app/routes/rooms/$type.jsx

- Source: [app/routes/rooms/$type.jsx](file:///Users/fidaali/FindoTrip/app/routes/rooms/$type.jsx) (105 lines)
- Exports: RoomDetail
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/rooms/index.jsx

- Source: [app/routes/rooms/index.jsx](file:///Users/fidaali/FindoTrip/app/routes/rooms/index.jsx) (160 lines)
- Exports: Rooms
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/features/rooms/Apartments`, `~/components/features/rooms/GuestRooms`, `~/components/features/rooms/HomePage`, `~/components/features/rooms/PopularAttractions`, `~/components/layout/Footer`, `~/components/ui/button`, `~/components/ui/card`

## app/routes/search.tsx

- Source: [app/routes/search.tsx](file:///Users/fidaali/FindoTrip/app/routes/search.tsx) (1199 lines)
- Exports: ErrorBoundary, SearchPage, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: property.aggregate, property.count, property.findMany, tour.count, tour.findMany, vehicle.count, vehicle.findMany
- Query/form fields: amenities, checkIn, checkOut, difficulty, features, fuelType, guests, languages, limit, location, page, passengers, priceMax, priceMin, propertyType, rating, serviceType, sortBy, tourCategory, transmission, vehicleType, viewMode
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/session-test.tsx

- Source: [app/routes/session-test.tsx](file:///Users/fidaali/FindoTrip/app/routes/session-test.tsx) (103 lines)
- Exports: SessionTest, loader
- Identity/guard calls: getUser, getUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/lib/auth/auth.server`

## app/routes/sitemap[.]xml.tsx

- Source: [app/routes/sitemap[.]xml.tsx](file:///Users/fidaali/FindoTrip/app/routes/sitemap[.]xml.tsx) (124 lines)
- Exports: loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: accommodation.findMany, car.findMany, tourGuide.findMany
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/stays.id.tsx

- Source: [app/routes/stays.id.tsx](file:///Users/fidaali/FindoTrip/app/routes/stays.id.tsx) (299 lines)
- Exports: AccommodationDetail, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: accommodation.findUnique
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/db/db.server`

## app/routes/team.tsx

- Source: [app/routes/team.tsx](file:///Users/fidaali/FindoTrip/app/routes/team.tsx) (214 lines)
- Exports: Team, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/terms.tsx

- Source: [app/routes/terms.tsx](file:///Users/fidaali/FindoTrip/app/routes/terms.tsx) (179 lines)
- Exports: Terms, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/test-booking.tsx

- Source: [app/routes/test-booking.tsx](file:///Users/fidaali/FindoTrip/app/routes/test-booking.tsx) (257 lines)
- Exports: TestBooking, loader
- Identity/guard calls: requireUserId
- Direct database calls: commission.create, notification.createMany, payment.create, property.findFirst, propertyBooking.create, unavailableDate.create
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/tips.tsx

- Source: [app/routes/tips.tsx](file:///Users/fidaali/FindoTrip/app/routes/tips.tsx) (193 lines)
- Exports: Tips, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/tour-guide.bookings.tsx

- Source: [app/routes/tour-guide.bookings.tsx](file:///Users/fidaali/FindoTrip/app/routes/tour-guide.bookings.tsx) (357 lines)
- Exports: BookingManagement, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: CANCELLED, COMPLETED, CONFIRMED, PAID, PENDING, REFUNDED
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/tour-guide.dashboard.tsx

- Source: [app/routes/tour-guide.dashboard.tsx](file:///Users/fidaali/FindoTrip/app/routes/tour-guide.dashboard.tsx) (328 lines)
- Exports: TourGuideDashboard, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/support/SupportButton`, `~/lib/auth/auth.server`

## app/routes/tour-guide.profile.tsx

- Source: [app/routes/tour-guide.profile.tsx](file:///Users/fidaali/FindoTrip/app/routes/tour-guide.profile.tsx) (104 lines)
- Exports: TourGuideProfile, action, loader
- Identity/guard calls: getUser, requireUserId
- Direct database calls: user.update
- Query/form fields: avatar, intent
- Action branches/literal cases: update-avatar
- Local dependencies: `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/tour-guide.schedule.tsx

- Source: [app/routes/tour-guide.schedule.tsx](file:///Users/fidaali/FindoTrip/app/routes/tour-guide.schedule.tsx) (403 lines)
- Exports: ScheduleManagement, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/tour-guide.tours.new.tsx

- Source: [app/routes/tour-guide.tours.new.tsx](file:///Users/fidaali/FindoTrip/app/routes/tour-guide.tours.new.tsx) (443 lines)
- Exports: NewTour, action, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/tour-guide.tours.tsx

- Source: [app/routes/tour-guide.tours.tsx](file:///Users/fidaali/FindoTrip/app/routes/tour-guide.tours.tsx) (319 lines)
- Exports: TourManagement, loader
- Identity/guard calls: requireUserId
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/lib/auth/auth.server`

## app/routes/tour.$id.tsx

- Source: [app/routes/tour.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/tour.$id.tsx) (3 lines)
- Exports: no named exports detected
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/tours.$id.tsx

- Source: [app/routes/tours.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/tours.$id.tsx) (962 lines)
- Exports: TourDetailPage, loader
- Identity/guard calls: getUserId
- Direct database calls: tour.findUnique, user.findUnique, wishlist.findFirst
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/chat`, `~/components/common/FloatingShareButton`, `~/components/common/ShareModal`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/tours/index.tsx

- Source: [app/routes/tours/index.tsx](file:///Users/fidaali/FindoTrip/app/routes/tours/index.tsx) (1340 lines)
- Exports: ToursPage, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: tour.aggregate, tour.count, tour.findMany
- Query/form fields: activityType, category, days, difficulty, groupSize, limit, location, maxPrice, minPrice, page, search, sortBy
- Action branches/literal cases: none detected
- Local dependencies: `~/components/TourCard`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/db/db.server`

## app/routes/user-agreement.tsx

- Source: [app/routes/user-agreement.tsx](file:///Users/fidaali/FindoTrip/app/routes/user-agreement.tsx) (315 lines)
- Exports: UserAgreement, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/card`

## app/routes/vehicle.$id.tsx

- Source: [app/routes/vehicle.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/vehicle.$id.tsx) (3 lines)
- Exports: no named exports detected
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: none

## app/routes/vehicles.$id.tsx

- Source: [app/routes/vehicles.$id.tsx](file:///Users/fidaali/FindoTrip/app/routes/vehicles.$id.tsx) (793 lines)
- Exports: VehicleDetailPage, loader
- Identity/guard calls: getUserId
- Direct database calls: vehicle.findUnique, wishlist.findFirst
- Query/form fields: none detected
- Action branches/literal cases: none detected
- Local dependencies: `~/components/chat`, `~/components/common/FloatingShareButton`, `~/components/common/ShareModal`, `~/lib/auth/auth.server`, `~/lib/db/db.server`

## app/routes/vehicles/index.tsx

- Source: [app/routes/vehicles/index.tsx](file:///Users/fidaali/FindoTrip/app/routes/vehicles/index.tsx) (997 lines)
- Exports: ErrorBoundary, VehiclesPage, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: vehicle.aggregate, vehicle.count, vehicle.findMany
- Query/form fields: category, days, fuelType, limit, location, maxPrice, minPrice, page, pickupDate, returnDate, search, sortBy, transmission
- Action branches/literal cases: none detected
- Local dependencies: `~/components/VehicleCard`, `~/components/ui/button`, `~/components/ui/card`, `~/lib/db/db.server`

## app/routes/weather.tsx

- Source: [app/routes/weather.tsx](file:///Users/fidaali/FindoTrip/app/routes/weather.tsx) (518 lines)
- Exports: WeatherPage, loader
- Identity/guard calls: none detected; not a security verdict
- Direct database calls: none detected; may delegate to services
- Query/form fields: location
- Action branches/literal cases: none detected
- Local dependencies: `~/components/ui/button`, `~/components/ui/card`, `~/components/ui/input`, `~/components/ui/label`
