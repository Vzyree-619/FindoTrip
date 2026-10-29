---
tags: [findotrip, inventory]
status: static-analysis
---

# Server modules and client capabilities

Exports and direct database calls are extracted after removing block comments and whole-line comments; this is a navigation aid, not a TypeScript parser.

## app/contexts/BookingContext.tsx

- Source: [app/contexts/BookingContext.tsx](file:///Users/fidaali/FindoTrip/app/contexts/BookingContext.tsx)
- Lines: 69
- Exports: BookingProvider, useBooking
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useAccessibility.ts

- Source: [app/hooks/useAccessibility.ts](file:///Users/fidaali/FindoTrip/app/hooks/useAccessibility.ts)
- Lines: 198
- Exports: ScreenReaderAnnouncement, SkipToContent, a11yUtils, useFocusTrap, useHighContrast, useKeyboardNavigation, useReducedMotion, useScreenReader
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useBrowserNotifications.ts

- Source: [app/hooks/useBrowserNotifications.ts](file:///Users/fidaali/FindoTrip/app/hooks/useBrowserNotifications.ts)
- Lines: 55
- Exports: useBrowserNotifications
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useFavorites.ts

- Source: [app/hooks/useFavorites.ts](file:///Users/fidaali/FindoTrip/app/hooks/useFavorites.ts)
- Lines: 127
- Exports: useFavorites
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useImageCompression.ts

- Source: [app/hooks/useImageCompression.ts](file:///Users/fidaali/FindoTrip/app/hooks/useImageCompression.ts)
- Lines: 84
- Exports: useImageCompression
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useKeyboardHeight.ts

- Source: [app/hooks/useKeyboardHeight.ts](file:///Users/fidaali/FindoTrip/app/hooks/useKeyboardHeight.ts)
- Lines: 57
- Exports: useKeyboardHeight
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useNetwork.ts

- Source: [app/hooks/useNetwork.ts](file:///Users/fidaali/FindoTrip/app/hooks/useNetwork.ts)
- Lines: 186
- Exports: useImageOptimization, useNetwork, useOfflineSync, usePerformanceMonitor
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useNotificationsStream.ts

- Source: [app/hooks/useNotificationsStream.ts](file:///Users/fidaali/FindoTrip/app/hooks/useNotificationsStream.ts)
- Lines: 56
- Exports: useNotificationsStream
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useOfflineQueue.ts

- Source: [app/hooks/useOfflineQueue.ts](file:///Users/fidaali/FindoTrip/app/hooks/useOfflineQueue.ts)
- Lines: 122
- Exports: useOfflineQueue
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/usePresence.ts

- Source: [app/hooks/usePresence.ts](file:///Users/fidaali/FindoTrip/app/hooks/usePresence.ts)
- Lines: 42
- Exports: usePresence
- Direct database calls: none detected
- Dependencies: none detected

## app/hooks/useRealTimeChat.ts

- Source: [app/hooks/useRealTimeChat.ts](file:///Users/fidaali/FindoTrip/app/hooks/useRealTimeChat.ts)
- Lines: 191
- Exports: useRealTimeChat
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/admin.server.ts

- Source: [app/lib/admin.server.ts](file:///Users/fidaali/FindoTrip/app/lib/admin.server.ts)
- Lines: 366
- Exports: blockIP, createBackup, getAdminStats, getRecentActivity, getSystemHealth, logActivity, logAdminAction, requireAdmin, sendNotification, unblockIP
- Direct database calls: activityLog.create, activityLog.findMany, auditLog.count, auditLog.create, backupInfo.create, backupInfo.findFirst, blockedIP.create, blockedIP.delete, booking.aggregate, booking.count, notificationLog.create, property.count, supportTicket.count, tour.count, user.count, user.findUnique, vehicle.count
- Dependencies: ~/lib/auth/auth.server, ~/lib/db/db.server

## app/lib/auth/auth-strategies.server.ts

- Source: [app/lib/auth/auth-strategies.server.ts](file:///Users/fidaali/FindoTrip/app/lib/auth/auth-strategies.server.ts)
- Lines: 160
- Exports: authenticator
- Direct database calls: user.create, user.findUnique, user.update
- Dependencies: ~/lib/auth/auth.server, ~/lib/db/db.server

## app/lib/auth/auth.server.js

- Source: [app/lib/auth/auth.server.js](file:///Users/fidaali/FindoTrip/app/lib/auth/auth.server.js)
- Lines: 105
- Exports: destroyUserSession, getUserFromSession, login, requireUserSession, signup
- Direct database calls: user.create, user.findFirst
- Dependencies: ~/lib/db/database.server

## app/lib/auth/auth.server.ts

- Source: [app/lib/auth/auth.server.ts](file:///Users/fidaali/FindoTrip/app/lib/auth/auth.server.ts)
- Lines: 296
- Exports: createPasswordResetToken, createUserSession, getUser, getUserId, getUserSession, hashPassword, login, logout, register, requireCarProvider, requireRole, requireTourGuide, requireUserId, resetPassword, sessionStorage, validatePasswordResetToken, verifyPassword
- Direct database calls: passwordResetToken.create, passwordResetToken.deleteMany, passwordResetToken.findUnique, passwordResetToken.update, tourGuide.create, user.create, user.findUnique, user.update
- Dependencies: ~/lib/db/db.server

## app/lib/auth/middleware.ts

- Source: [app/lib/auth/middleware.ts](file:///Users/fidaali/FindoTrip/app/lib/auth/middleware.ts)
- Lines: 40
- Exports: requireAdmin, requireCustomer, requirePropertyOwner, requireProvider, requireRole, requireTourGuide, requireVehicleOwner
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/availability.server.ts

- Source: [app/lib/availability.server.ts](file:///Users/fidaali/FindoTrip/app/lib/availability.server.ts)
- Lines: 754
- Exports: checkDateRangeAvailability, checkRoomAvailability, getAvailabilitySummary, getMaximumStay, getMinimumStay, getRoomAvailabilityCalendar, suggestAlternativeDates
- Direct database calls: propertyBooking.aggregate, roomAvailability.findUnique, roomType.findUnique, seasonalPricing.findFirst, specialEventPricing.findFirst
- Dependencies: ~/lib/db/db.server

## app/lib/chat-insights.server.ts

- Source: [app/lib/chat-insights.server.ts](file:///Users/fidaali/FindoTrip/app/lib/chat-insights.server.ts)
- Lines: 456
- Exports: generateAdminInsights, generateProviderInsights
- Direct database calls: user.findUnique
- Dependencies: ~/lib/db/db.server

## app/lib/chat-security.server.ts

- Source: [app/lib/chat-security.server.ts](file:///Users/fidaali/FindoTrip/app/lib/chat-security.server.ts)
- Lines: 358
- Exports: checkRateLimit, decryptSensitiveData, detectSpam, encryptSensitiveData, generateAuditHash, generateSecureToken, isUserBlocked, logSecurityEvent, sanitizeForLogging, sanitizeMessage, validateAndUploadFile, validateUserInput
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/chat.server.ts

- Source: [app/lib/chat.server.ts](file:///Users/fidaali/FindoTrip/app/lib/chat.server.ts)
- Lines: 885
- Exports: canUserAccessConversation, deleteConversation, deleteMessage, editMessage, formatConversationDetails, getConversationById, getConversationMessages, getOrCreateConversation, getUnreadCount, getUserConversations, hydrateParticipants, markAsRead, markMessagesAsRead, searchConversations, sendChatNotification, sendMessage, validateChatPermissions
- Direct database calls: chatNotification.createMany, conversation.create, conversation.findFirst, conversation.findMany, conversation.findUnique, conversation.update, message.create, message.delete, message.findMany, message.findUnique, message.update, message.updateMany, user.findMany, user.findUnique, user.updateMany
- Dependencies: ~/lib/db/db.server

## app/lib/chat/presence.server.ts

- Source: [app/lib/chat/presence.server.ts](file:///Users/fidaali/FindoTrip/app/lib/chat/presence.server.ts)
- Lines: 43
- Exports: getPresence, isOnline, lastSeen, setOffline, setOnline, touch
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/chat/typing.server.ts

- Source: [app/lib/chat/typing.server.ts](file:///Users/fidaali/FindoTrip/app/lib/chat/typing.server.ts)
- Lines: 59
- Exports: getTyping, setTyping
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/db/database.server.js

- Source: [app/lib/db/database.server.js](file:///Users/fidaali/FindoTrip/app/lib/db/database.server.js)
- Lines: 19
- Exports: none detected
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/db/db.server.ts

- Source: [app/lib/db/db.server.ts](file:///Users/fidaali/FindoTrip/app/lib/db/db.server.ts)
- Lines: 23
- Exports: none detected
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/email/email.server.ts

- Source: [app/lib/email/email.server.ts](file:///Users/fidaali/FindoTrip/app/lib/email/email.server.ts)
- Lines: 640
- Exports: generateBookingConfirmationEmail, generateBookingReminderEmail, generateCancellationEmail, generatePasswordResetEmail, generateProviderReviewAlertEmail, generateReviewInviteEmail, generateWelcomeEmail, sendBookingConfirmationEmail, sendBookingReminderEmail, sendCancellationEmail, sendEmail, sendPasswordResetEmail, sendProviderReviewAlertEmail, sendReviewInviteEmail, sendWelcomeEmail
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/messaging.server.ts

- Source: [app/lib/messaging.server.ts](file:///Users/fidaali/FindoTrip/app/lib/messaging.server.ts)
- Lines: 84
- Exports: listConversations, listMessages, markMessagesRead, sendMessage
- Direct database calls: message.create, message.findMany, message.updateMany
- Dependencies: ~/lib/db/db.server, ~/lib/realtime.server

## app/lib/middleware/rate-limit.server.ts

- Source: [app/lib/middleware/rate-limit.server.ts](file:///Users/fidaali/FindoTrip/app/lib/middleware/rate-limit.server.ts)
- Lines: 339
- Exports: checkRateLimit, clearRateLimit, createRateLimitMiddleware, getRateLimitStatus, isUserLocked, rateLimitApiCalls, rateLimitConversations, rateLimitFileUploads, rateLimitLoginAttempts, rateLimitMessages, rateLimitMiddleware
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/notifications.server.ts

- Source: [app/lib/notifications.server.ts](file:///Users/fidaali/FindoTrip/app/lib/notifications.server.ts)
- Lines: 72
- Exports: createAndDispatchNotification, listUserNotifications, markNotificationsRead
- Direct database calls: notification.create, notification.findMany, notification.updateMany, user.findUnique
- Dependencies: ~/lib/db/db.server, ~/lib/email/email.server, ~/lib/realtime.server

## app/lib/pricing.server.ts

- Source: [app/lib/pricing.server.ts](file:///Users/fidaali/FindoTrip/app/lib/pricing.server.ts)
- Lines: 301
- Exports: calculateRoomPrice, calculateStayPrice
- Direct database calls: discountRule.findMany, roomAvailability.findUnique, roomType.findUnique, seasonalPricing.findFirst, specialEventPricing.findFirst
- Dependencies: ~/lib/db/db.server

## app/lib/property.server.ts

- Source: [app/lib/property.server.ts](file:///Users/fidaali/FindoTrip/app/lib/property.server.ts)
- Lines: 432
- Exports: calculateBookingPrice, checkRoomAvailability, filterPropertiesByRoomAvailability, getPropertiesWithStartingPrices, getPropertyStartingPrice, getPropertyWithStartingPrice
- Direct database calls: property.findMany, property.findUnique, propertyBooking.count, propertyBooking.findMany, roomType.findFirst, roomType.findMany, roomType.findUnique
- Dependencies: ~/lib/db/db.server

## app/lib/property.utils.ts

- Source: [app/lib/property.utils.ts](file:///Users/fidaali/FindoTrip/app/lib/property.utils.ts)
- Lines: 35
- Exports: calculateBookingPrice
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/ratings.server.ts

- Source: [app/lib/ratings.server.ts](file:///Users/fidaali/FindoTrip/app/lib/ratings.server.ts)
- Lines: 502
- Exports: calculateProviderRating, calculateServiceRating, checkRatingThreshold, createReviewRequest, processReviewSubmission, sendRatingAlert, updateProviderRating, updateServiceRating
- Direct database calls: notification.create, property.update, propertyBooking.findUnique, review.findMany, review.findUnique, reviewRequest.create, reviewRequest.findFirst, reviewRequest.updateMany, tour.update, tourBooking.findUnique, user.findUnique, user.update, vehicle.update, vehicleBooking.findUnique
- Dependencies: ~/lib/db/db.server, ~/lib/email/email.server

## app/lib/realtime.server.ts

- Source: [app/lib/realtime.server.ts](file:///Users/fidaali/FindoTrip/app/lib/realtime.server.ts)
- Lines: 96
- Exports: publishToUser, streamNotifications
- Direct database calls: user.update
- Dependencies: ~/lib/chat/presence.server, ~/lib/db/db.server

## app/lib/review-requests.server.ts

- Source: [app/lib/review-requests.server.ts](file:///Users/fidaali/FindoTrip/app/lib/review-requests.server.ts)
- Lines: 357
- Exports: cleanupExpiredReviewRequests, createReviewRequestForBooking, getPendingReviewRequests, getReviewRequestStats, markReviewRequestCompleted, processCompletedBookings, sendReviewReminders
- Direct database calls: propertyBooking.findMany, propertyBooking.findUnique, reviewRequest.findMany, reviewRequest.groupBy, reviewRequest.update, reviewRequest.updateMany, tourBooking.findMany, tourBooking.findUnique, vehicleBooking.findMany, vehicleBooking.findUnique
- Dependencies: ~/lib/db/db.server, ~/lib/ratings.server

## app/lib/reviews.server.ts

- Source: [app/lib/reviews.server.ts](file:///Users/fidaali/FindoTrip/app/lib/reviews.server.ts)
- Lines: 423
- Exports: createReview, deleteUserReview, flagReview, getBookingsPendingReview, getServiceRatingSummary, getServiceReviews, getUserReviews, moderateReview, replyToReview, sendReviewInviteForBooking
- Direct database calls: analytics.create, notification.create, property.findMany, property.findUnique, property.update, propertyBooking.findFirst, propertyBooking.findMany, propertyBooking.findUnique, propertyOwner.update, review.aggregate, review.create, review.delete, review.findFirst, review.findMany, review.groupBy, review.update, review.updateMany, tour.findMany, tour.findUnique, tour.update, tourBooking.findFirst, tourBooking.findMany, tourBooking.findUnique, tourGuide.update, user.findUnique, vehicle.findMany, vehicle.findUnique, vehicle.update, vehicleBooking.findFirst, vehicleBooking.findMany, vehicleBooking.findUnique, vehicleOwner.update
- Dependencies: ~/lib/db/db.server, ~/lib/email/email.server

## app/lib/search.server.ts

- Source: [app/lib/search.server.ts](file:///Users/fidaali/FindoTrip/app/lib/search.server.ts)
- Lines: 612
- Exports: boostHighRatedServices, filterByMinimumRating, getTrendingServices, searchServices
- Direct database calls: property.findMany, tour.findMany, vehicle.findMany
- Dependencies: ~/lib/db/db.server

## app/lib/session.server.ts

- Source: [app/lib/session.server.ts](file:///Users/fidaali/FindoTrip/app/lib/session.server.ts)
- Lines: 88
- Exports: createUserSession, getUser, getUserId, logout, requireUserId
- Direct database calls: user.findUnique
- Dependencies: ~/lib/db/db.server

## app/lib/utils.ts

- Source: [app/lib/utils.ts](file:///Users/fidaali/FindoTrip/app/lib/utils.ts)
- Lines: 7
- Exports: cn
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/utils/abuse-prevention.server.ts

- Source: [app/lib/utils/abuse-prevention.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/abuse-prevention.server.ts)
- Lines: 645
- Exports: banUser, createUserViolation, detectHarassmentPatterns, getAbuseReports, getAbuseStatistics, getFlaggedUsers, getUserAbuseHistory, reportAbuse, suspendUser, updateAbuseReportStatus
- Direct database calls: abuseReport.count, abuseReport.create, abuseReport.findMany, abuseReport.groupBy, abuseReport.update, supportMessage.findMany, user.update, userFlag.count, userFlag.create, userFlag.findMany, userViolation.count, userViolation.create, userViolation.findMany
- Dependencies: ~/lib/db/db.server

## app/lib/utils/admin.server.ts

- Source: [app/lib/utils/admin.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/admin.server.ts)
- Lines: 30
- Exports: getSuperAdmin
- Direct database calls: user.findFirst
- Dependencies: ~/lib/db/db.server

## app/lib/utils/approval-support.server.ts

- Source: [app/lib/utils/approval-support.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/approval-support.server.ts)
- Lines: 373
- Exports: createApprovalSupportTicket, getApprovalSupportTickets, handleApprovalDecision, handleDocumentUpload, linkApprovalToService, requestAdditionalDocuments
- Direct database calls: notification.create, supportMessage.create, supportTicket.create, supportTicket.findMany, supportTicket.findUnique, supportTicket.update
- Dependencies: ~/lib/db/db.server

## app/lib/utils/audit-logging.server.ts

- Source: [app/lib/utils/audit-logging.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/audit-logging.server.ts)
- Lines: 453
- Exports: cleanupOldAuditLogs, exportAuditLogs, getAdminAuditLogs, getAuditStatistics, getConversationAuditLogs, getUserAuditLogs, logAuditEvent, logChatAuditEvent, searchAuditLogs, verifyAuditLogIntegrity
- Direct database calls: auditLog.create, chatAuditLog.count, chatAuditLog.create, chatAuditLog.deleteMany, chatAuditLog.findMany, chatAuditLog.groupBy
- Dependencies: ~/lib/db/db.server

## app/lib/utils/booking-utils.server.ts

- Source: [app/lib/utils/booking-utils.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/booking-utils.server.ts)
- Lines: 519
- Exports: blockServiceDates, calculateBookingPricing, calculateCommission, checkServiceAvailability, createBookingNotifications, generateBookingNumber, generateBookingVoucher, getBookingById, sendBookingConfirmationEmail, updateBookingStatus, updateServiceStatistics
- Direct database calls: commission.create, notification.create, notification.createMany, property.update, propertyBooking.findMany, propertyBooking.findUnique, propertyBooking.update, tour.update, tourBooking.findMany, tourBooking.findUnique, tourBooking.update, unavailableDate.create, unavailableDate.findMany, vehicle.update, vehicleBooking.findMany, vehicleBooking.findUnique, vehicleBooking.update
- Dependencies: ~/lib/db/db.server, ~/lib/reviews.server

## app/lib/utils/bookings.server.ts

- Source: [app/lib/utils/bookings.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/bookings.server.ts)
- Lines: 485
- Exports: cancelBooking, cancelBookingWithCleanup, confirmBooking, createBookingWithIntegration, getBooking, getBookingByNumber, getUserBookings, getUserBookingsCount, updateBookingStatus
- Direct database calls: propertyBooking.count, propertyBooking.create, propertyBooking.findMany, propertyBooking.findUnique, propertyBooking.update, tourBooking.count, tourBooking.create, tourBooking.findMany, tourBooking.findUnique, tourBooking.update, unavailableDate.deleteMany, vehicleBooking.count, vehicleBooking.create, vehicleBooking.findMany, vehicleBooking.findUnique, vehicleBooking.update
- Dependencies: ~/lib/db/db.server

## app/lib/utils/calendar.server.ts

- Source: [app/lib/utils/calendar.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/calendar.server.ts)
- Lines: 535
- Exports: blockServiceDates, exportCalendarToICS, getProviderCalendarOverview, getServiceAvailability, getServiceCalendarEvents, syncWithExternalCalendar, unblockServiceDates
- Direct database calls: property.findMany, propertyBooking.findMany, tour.findMany, tourBooking.findMany, unavailableDate.create, unavailableDate.deleteMany, unavailableDate.findMany, vehicle.findMany, vehicleBooking.findMany
- Dependencies: ~/lib/db/db.server

## app/lib/utils/chat-analytics.server.ts

- Source: [app/lib/utils/chat-analytics.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/chat-analytics.server.ts)
- Lines: 841
- Exports: calculateProviderPerformanceScore, getCustomerChatInsights, getPlatformChatMetrics, getProviderChatMetrics, getRealTimeChatActivity
- Direct database calls: propertyBooking.findMany, supportMessage.count, supportMessage.findMany, supportTicket.count, supportTicket.findMany, user.count
- Dependencies: ~/lib/db/db.server

## app/lib/utils/commission.server.ts

- Source: [app/lib/utils/commission.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/commission.server.ts)
- Lines: 480
- Exports: calculateCommission, createCommission, createPayoutRequest, disputeCommission, getCommissionAnalytics, getCommissionStats, getPayoutStats, getPendingPayouts, getProviderCommissions, getProviderPayouts, processPayout, resolveCommissionDispute, updateCommissionStatus
- Direct database calls: commission.aggregate, commission.create, commission.findMany, commission.groupBy, commission.update, commission.updateMany, notification.create, payout.aggregate, payout.create, payout.findMany, payout.findUnique, payout.groupBy, payout.update
- Dependencies: ~/lib/db/db.server

## app/lib/utils/notifications.server.ts

- Source: [app/lib/utils/notifications.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/notifications.server.ts)
- Lines: 500
- Exports: cleanupOldNotifications, createBookingNotifications, createNotification, createNotifications, getNotificationStats, getUnreadNotificationCount, getUserNotifications, markAllNotificationsAsRead, markNotificationAsRead, notifyBookingCancellation, notifyBookingConfirmation, notifyListingApproval, notifyNewMessage, notifyNewReview, notifyPaymentFailed, notifyPaymentReceived, notifyProfileVerification, notifyProviderNewBooking, notifySystemAnnouncement
- Direct database calls: notification.count, notification.create, notification.createMany, notification.deleteMany, notification.findMany, notification.groupBy, notification.update, notification.updateMany
- Dependencies: ~/lib/db/db.server

## app/lib/utils/performance-scoring.server.ts

- Source: [app/lib/utils/performance-scoring.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/performance-scoring.server.ts)
- Lines: 498
- Exports: getPerformanceInsights, getPerformanceLeaderboard, getProviderPerformanceReport
- Direct database calls: propertyBooking.aggregate, propertyBooking.count, review.findMany, tourBooking.aggregate, tourBooking.count, user.findMany, vehicleBooking.aggregate, vehicleBooking.count
- Dependencies: ~/lib/db/db.server, ~/lib/utils/chat-analytics.server

## app/lib/utils/support.server.ts

- Source: [app/lib/utils/support.server.ts](file:///Users/fidaali/FindoTrip/app/lib/utils/support.server.ts)
- Lines: 655
- Exports: addSupportMessage, assignSupportTicket, createSupportTicket, escalateSupportTicket, getAdminSupportTickets, getProviderSupportTickets, getSupportAnalytics, getSupportTicketDetails, getUnreadSupportMessageCount, markSupportMessageAsRead, rateSupportTicket, updateSupportTicketStatus
- Direct database calls: notification.create, supportMessage.count, supportMessage.create, supportMessage.update, supportTicket.create, supportTicket.findMany, supportTicket.findUnique, supportTicket.update
- Dependencies: ~/lib/db/db.server

## app/lib/validations/input.server.js

- Source: [app/lib/validations/input.server.js](file:///Users/fidaali/FindoTrip/app/lib/validations/input.server.js)
- Lines: 385
- Exports: addActivity, addCarRental, addData, addHotel, addTour, getActivitiesData, getCarData, getHotel, getHotelData
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/validations/validation.server.js

- Source: [app/lib/validations/validation.server.js](file:///Users/fidaali/FindoTrip/app/lib/validations/validation.server.js)
- Lines: 157
- Exports: validateFormInput
- Direct database calls: none detected
- Dependencies: none detected

## app/lib/validations/validation.server.ts

- Source: [app/lib/validations/validation.server.ts](file:///Users/fidaali/FindoTrip/app/lib/validations/validation.server.ts)
- Lines: 227
- Exports: accommodationSearchSchema, accommodationTypeSchema, bookingStatusSchema, createAccommodationSchema, createBookingSchema, createCarSchema, createPaymentSchema, createReviewSchema, createTourGuideSchema, createUserSchema, loginSchema, updateAccommodationSchema, updateBookingSchema, updateCarSchema, updateTourGuideSchema, updateUserSchema, userRoleSchema, validateSchema
- Direct database calls: none detected
- Dependencies: none detected

## app/models/AdminSystemModels.ts

- Source: [app/models/AdminSystemModels.ts](file:///Users/fidaali/FindoTrip/app/models/AdminSystemModels.ts)
- Lines: 442
- Exports: AdminSystemModels
- Direct database calls: none detected
- Dependencies: none detected

## app/models/ChatAuditLog.ts

- Source: [app/models/ChatAuditLog.ts](file:///Users/fidaali/FindoTrip/app/models/ChatAuditLog.ts)
- Lines: 420
- Exports: cleanupOldAuditLogs, createAuditLog, getConversationAuditLogs, getSecurityViolations, getUserAuditLogs, logAdminAccess, logFileUpload, logMessageReceived, logMessageReport, logMessageSent, logSecurityViolation, logUserBlocked, verifyAuditLogIntegrity
- Direct database calls: chatAuditLog.create, chatAuditLog.deleteMany, chatAuditLog.findMany, chatAuditLog.findUnique
- Dependencies: ~/lib/chat-security.server, ~/lib/db/db.server
