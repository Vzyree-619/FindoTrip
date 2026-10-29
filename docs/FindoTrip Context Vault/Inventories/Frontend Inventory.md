---
project: FindoTrip
tags: [findotrip, inventory]
---

# Frontend Inventory

Every tracked application component/hook/context and its detected local dependencies. This is a source capability index; exported UI is not proof of a mounted working feature. Browser paths below are static call strings, not a verified route manifest.

## app/components/FeaturedTours.tsx

- Source lines: 420
- Detected named exports: FeaturedTours
- Local imports: ~/hooks/useFavorites
- Browser request/stream strings: none detected

## app/components/FeaturedVehicles.tsx

- Source lines: 525
- Detected named exports: FeaturedVehicles
- Local imports: none detected
- Browser request/stream strings: `/api/wishlist-toggle`, `/dashboard/favorites`

## app/components/SearchAutocomplete.tsx

- Source lines: 443
- Detected named exports: SearchAutocomplete
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/SearchResults.tsx

- Source lines: 607
- Detected named exports: SearchResults
- Local imports: ~/components/common/ShareModal
- Browser request/stream strings: none detected

## app/components/TourCard.tsx

- Source lines: 370
- Detected named exports: TourCard, TourCardSkeleton, TourGrid
- Local imports: ~/hooks/useFavorites
- Browser request/stream strings: none detected

## app/components/VehicleCard.tsx

- Source lines: 554
- Detected named exports: VehicleCard, VehicleCardSkeleton, VehicleComparison, VehicleGrid
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/admin/AdminNavigation.tsx

- Source lines: 383
- Detected named exports: AdminNavigation
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/analytics/CommunicationBadge.tsx

- Source lines: 208
- Detected named exports: CommunicationBadge, CommunicationScore, ProviderCommunicationCard
- Local imports: ~/components/ui/badge
- Browser request/stream strings: none detected

## app/components/booking/AlternativeDates.tsx

- Source lines: 107
- Detected named exports: AlternativeDates
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/booking/AvailabilityMessage.tsx

- Source lines: 140
- Detected named exports: AvailabilityMessage
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/booking/DatePicker.tsx

- Source lines: 415
- Detected named exports: DatePicker
- Local imports: ~/components/ui/button, ~/lib/availability.server
- Browser request/stream strings: none detected

## app/components/calendar/BulkEditModal.tsx

- Source lines: 151
- Detected named exports: BulkEditModal
- Local imports: ~/components/ui/button, ~/components/ui/card, ~/components/ui/ui/dialog, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/calendar/DateEditModal.tsx

- Source lines: 282
- Detected named exports: DateEditModal
- Local imports: ~/components/ui/button, ~/components/ui/checkbox, ~/components/ui/input, ~/components/ui/label, ~/components/ui/select, ~/components/ui/textarea, ~/components/ui/ui/dialog, ~/components/ui/ui/radio-group
- Browser request/stream strings: none detected

## app/components/calendar/RoomCalendar.tsx

- Source lines: 398
- Detected named exports: RoomCalendar
- Local imports: ~/components/ui/button, ~/components/ui/card, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/chat/AttachmentPreview.tsx

- Source lines: 50
- Detected named exports: AttachmentPreview
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/ChatBottomSheet.tsx

- Source lines: 58
- Detected named exports: ChatBottomSheet
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/ChatButton.tsx

- Source lines: 77
- Detected named exports: ChatButton
- Local imports: none detected
- Browser request/stream strings: `/api/chat/conversations`

## app/components/chat/ChatContainer.tsx

- Source lines: 291
- Detected named exports: ChatContainer
- Local imports: ~/hooks/useNotificationsStream
- Browser request/stream strings: `/api/chat/conversations/${cid}/messages`, `/api/chat/conversations?limit=50`

## app/components/chat/ChatFloatingButton.tsx

- Source lines: 63
- Detected named exports: ChatFloatingButton
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/ChatInput.tsx

- Source lines: 175
- Detected named exports: ChatInput
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/ChatInterface.tsx

- Source lines: 633
- Detected named exports: ChatInterface
- Local imports: ~/hooks/useNotificationsStream
- Browser request/stream strings: `/api/chat.read`, `/api/chat/conversations`, `/api/chat/conversations/${cid}/messages`, `/api/chat/conversations/${convId}`, `/api/chat/conversations/${conversationId}`, `/api/chat/conversations/${conversationId}/messages?limit=50&before=${before || `, `/api/chat/messages/${messageId}`, `/api/chat/typing`

## app/components/chat/ChatNotificationBadge.tsx

- Source lines: 22
- Detected named exports: ChatNotificationBadge
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/ChatSettings.tsx

- Source lines: 173
- Detected named exports: ChatSettings
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/ChatSettingsModal.tsx

- Source lines: 196
- Detected named exports: ChatSettingsModal
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/ChatTestSuite.tsx

- Source lines: 102
- Detected named exports: ChatTestSuite
- Local imports: ~/components/ui/button
- Browser request/stream strings: `/api/chat.conversations`, `/api/chat.presence?userIds=test`, `/api/chat.read`, `/api/chat.send`, `/api/chat/typing`

## app/components/chat/ConversationList.tsx

- Source lines: 111
- Detected named exports: ConversationList
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/FloatingChatButton.tsx

- Source lines: 77
- Detected named exports: FloatingChatButton
- Local imports: none detected
- Browser request/stream strings: `/api/chat.send`

## app/components/chat/MessageBubble.tsx

- Source lines: 282
- Detected named exports: MessageBubble
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/MessageModal.tsx

- Source lines: 151
- Detected named exports: MessageModal
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/MobileChatInterface.tsx

- Source lines: 297
- Detected named exports: MobileChatInterface
- Local imports: ~/hooks/useBrowserNotifications, ~/hooks/useNotificationsStream
- Browser request/stream strings: `/api/chat.read`

## app/components/chat/MobileConversationList.tsx

- Source lines: 156
- Detected named exports: MobileConversationList
- Local imports: ~/hooks/usePresence
- Browser request/stream strings: none detected

## app/components/chat/ProgressiveImage.tsx

- Source lines: 60
- Detected named exports: ProgressiveImage
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/PublicChatButton.tsx

- Source lines: 54
- Detected named exports: PublicChatButton
- Local imports: ~/components/ui/button
- Browser request/stream strings: none detected

## app/components/chat/PublicChatModal.tsx

- Source lines: 324
- Detected named exports: PublicChatModal
- Local imports: ~/components/ui/button, ~/components/ui/input, ~/components/ui/label, ~/components/ui/textarea
- Browser request/stream strings: `/api/chat/public/conversation/${conversationId}`, `/api/chat/public/create`, `/api/chat/public/message`

## app/components/chat/SwipeableMessageBubble.tsx

- Source lines: 207
- Detected named exports: SwipeableMessageBubble
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/index.ts

- Source lines: 8
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/types.ts

- Source lines: 69
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/chat/utils.ts

- Source lines: 39
- Detected named exports: bytesToSize, clsx, formatTimeAgo, formatTimestamp
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/DocumentUpload.tsx

- Source lines: 400
- Detected named exports: DocumentRequirements, DocumentUpload, VerificationBadge
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/ErrorBoundary.tsx

- Source lines: 118
- Detected named exports: ErrorBoundary
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/FloatingShareButton.tsx

- Source lines: 124
- Detected named exports: FloatingShareButton
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/LazyImage.tsx

- Source lines: 239
- Detected named exports: ImageGallery, LazyImage
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/LoadingStates.tsx

- Source lines: 210
- Detected named exports: AccommodationGridSkeleton, CardSkeleton, ImagePlaceholder, ListSkeleton, LoadingButton, LoadingSpinner, OfflineIndicator, OnlineIndicator, PageLoading, ProgressBar, SearchLoading, TypingIndicator
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/PriceRangeSlider.tsx

- Source lines: 299
- Detected named exports: PriceRangeSlider
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/SEOHead.tsx

- Source lines: 198
- Detected named exports: StructuredData, generateMeta, generateStructuredData, structuredDataTemplates
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/ShareModal.tsx

- Source lines: 348
- Detected named exports: ShareModal
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/util/Error.jsx

- Source lines: 15
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/util/Logo.jsx

- Source lines: 9
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/common/util/Modal.jsx

- Source lines: 15
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/accommodations/Priceing.jsx

- Source lines: 133
- Detected named exports: Pricing
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/accommodations/PropertyCard.tsx

- Source lines: 325
- Detected named exports: PropertyCard
- Local imports: none detected
- Browser request/stream strings: `/api/wishlist-toggle`, `/dashboard/favorites`

## app/components/features/admin/comments.jsx

- Source lines: 74
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/admin/guestReview.jsx

- Source lines: 50
- Detected named exports: GuestReviews
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/admin/traveler.jsx

- Source lines: 53
- Detected named exports: TravelersAsking
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/blog/AddPage.jsx

- Source lines: 18
- Detected named exports: AddPage
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/blog/BlogSection.jsx

- Source lines: 102
- Detected named exports: BlogSection
- Local imports: ~/components/ui/button, ~/components/ui/card
- Browser request/stream strings: none detected

## app/components/features/blog/Landing.jsx

- Source lines: 13
- Detected named exports: Landing
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/expenses/ChartBar.jsx

- Source lines: 21
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/expenses/ExpenseForm.jsx

- Source lines: 195
- Detected named exports: ExpenseForm
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/expenses/ExpenseListItem.jsx

- Source lines: 20
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/expenses/ExpensesList.jsx

- Source lines: 29
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/home/AddPage.jsx

- Source lines: 18
- Detected named exports: AddPage
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/home/CarRentalSection.tsx

- Source lines: 518
- Detected named exports: CarRentalSection
- Local imports: ~/components/ui/badge, ~/components/ui/button, ~/components/ui/card, ~/lib/utils
- Browser request/stream strings: `/api/wishlist-toggle`, `/dashboard/favorites`

## app/components/features/home/FAQSection.tsx

- Source lines: 366
- Detected named exports: FAQSection
- Local imports: ~/components/chat/PublicChatButton, ~/components/ui/badge, ~/components/ui/button, ~/components/ui/card, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/features/home/InputForm/InputForm.jsx

- Source lines: 604
- Detected named exports: InputForm
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/home/InputForm/ShadcnComp/DatePicker.jsx

- Source lines: 60
- Detected named exports: none; may be a default export
- Local imports: ~/components/ui/button, ~/components/ui/calendar, ~/components/ui/popover
- Browser request/stream strings: none detected

## app/components/features/home/InputForm/ShadcnComp/TourDuration.jsx

- Source lines: 240
- Detected named exports: none; may be a default export
- Local imports: ~/components/ui/button, ~/components/ui/dropdown-menu
- Browser request/stream strings: none detected

## app/components/features/home/Register.jsx

- Source lines: 308
- Detected named exports: Register
- Local imports: ~/components/ui/badge, ~/components/ui/button, ~/components/ui/card, ~/components/ui/tabs
- Browser request/stream strings: none detected

## app/components/features/home/SearchForm.tsx

- Source lines: 669
- Detected named exports: SearchForm
- Local imports: ~/components/ui/button, ~/components/ui/card, ~/components/ui/input, ~/components/ui/label, ~/components/ui/select, ~/components/ui/tabs, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/features/home/Stays.jsx

- Source lines: 122
- Detected named exports: Stays
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/home/SubscriptionForm.jsx

- Source lines: 27
- Detected named exports: SubscriptionForm
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/home/TourPackages.jsx

- Source lines: 237
- Detected named exports: TourPackages
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/marketing/PricingPlan.jsx

- Source lines: 26
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/rooms/Apartments.jsx

- Source lines: 57
- Detected named exports: Apartments
- Local imports: ~/components/ui/button, ~/components/ui/card
- Browser request/stream strings: none detected

## app/components/features/rooms/Faq.jsx

- Source lines: 99
- Detected named exports: FAQ
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/rooms/GuestRooms.jsx

- Source lines: 52
- Detected named exports: GuestRooms
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/rooms/HomePage.jsx

- Source lines: 144
- Detected named exports: Room
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/rooms/PopularAttractions.jsx

- Source lines: 58
- Detected named exports: PopularAttractions
- Local imports: ~/components/ui/button, ~/components/ui/card
- Browser request/stream strings: none detected

## app/components/features/tours/Landing.jsx

- Source lines: 14
- Detected named exports: Landing
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/tours/OtherTours.jsx

- Source lines: 87
- Detected named exports: OtherTours
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/tours/TourSection.jsx

- Source lines: 218
- Detected named exports: TourSection
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/vehicles/carsPage.jsx

- Source lines: 108
- Detected named exports: CarsPage
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/features/vehicles/landing.jsx

- Source lines: 95
- Detected named exports: Landing
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/forms/auth/AuthForm.jsx

- Source lines: 78
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/layout/Footer.tsx

- Source lines: 343
- Detected named exports: Footer
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/layout/MobileNavigation.tsx

- Source lines: 218
- Detected named exports: MobileNavigation
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/layout/navigation/MainHeader.jsx

- Source lines: 73
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/layout/navigation/NavBar.jsx

- Source lines: 97
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/layout/navigation/NavBarWithAuth.tsx

- Source lines: 645
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: `/api/chat/unread-count`

## app/components/legal/PrivacyContent.tsx

- Source lines: 134
- Detected named exports: PrivacyContent
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/legal/TermsContent.tsx

- Source lines: 130
- Detected named exports: TermsContent
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/property/PropertyDetailTabs.tsx

- Source lines: 260
- Detected named exports: PropertyDetailTabs
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/property/PropertySearchWidget.tsx

- Source lines: 235
- Detected named exports: PropertySearchWidget
- Local imports: ~/components/ui/button, ~/components/ui/date-picker, ~/components/ui/label, ~/components/ui/select, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/property/RoomCard.tsx

- Source lines: 440
- Detected named exports: RoomCard
- Local imports: ~/components/booking/AlternativeDates, ~/components/booking/AvailabilityMessage, ~/lib/property.utils
- Browser request/stream strings: none detected

## app/components/property/RoomManagement.tsx

- Source lines: 796
- Detected named exports: RoomManagement
- Local imports: none detected
- Browser request/stream strings: `/api/properties/${propertyId}/rooms/${roomId}`

## app/components/reviews/UniversalReviewForm.tsx

- Source lines: 108
- Detected named exports: UniversalReviewForm
- Local imports: none detected
- Browser request/stream strings: `/api/upload-review-photo`

## app/components/support/SupportButton.tsx

- Source lines: 102
- Detected named exports: SupportButton
- Local imports: ~/components/ui/badge, ~/components/ui/button
- Browser request/stream strings: `/api/support/unread-count`

## app/components/support/SupportChat.tsx

- Source lines: 368
- Detected named exports: SupportChat
- Local imports: ~/components/ui/badge, ~/components/ui/button, ~/components/ui/card, ~/components/ui/input
- Browser request/stream strings: none detected

## app/components/ui/alert.tsx

- Source lines: 15
- Detected named exports: Alert, AlertDescription
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/ui/badge.tsx

- Source lines: 36
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/button.tsx

- Source lines: 57
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/calendar.tsx

- Source lines: 211
- Detected named exports: none; may be a default export
- Local imports: ~/components/ui/button, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/card.tsx

- Source lines: 76
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/checkbox.tsx

- Source lines: 21
- Detected named exports: Checkbox
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/ui/date-picker.tsx

- Source lines: 70
- Detected named exports: DatePicker
- Local imports: ~/components/ui/button, ~/components/ui/calendar, ~/components/ui/popover, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/dropdown-menu.tsx

- Source lines: 199
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/input.tsx

- Source lines: 22
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/label.tsx

- Source lines: 24
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/popover.tsx

- Source lines: 31
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/select.tsx

- Source lines: 158
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/separator.tsx

- Source lines: 5
- Detected named exports: Separator
- Local imports: none detected
- Browser request/stream strings: none detected

## app/components/ui/tabs.tsx

- Source lines: 53
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/textarea.tsx

- Source lines: 23
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/ui/button.tsx

- Source lines: 57
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/ui/calendar.tsx

- Source lines: 211
- Detected named exports: none; may be a default export
- Local imports: ~/components/ui/ui/button, ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/ui/dialog.tsx

- Source lines: 119
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/components/ui/ui/radio-group.tsx

- Source lines: 41
- Detected named exports: none; may be a default export
- Local imports: ~/lib/utils
- Browser request/stream strings: none detected

## app/contexts/BookingContext.tsx

- Source lines: 69
- Detected named exports: BookingProvider, useBooking
- Local imports: none detected
- Browser request/stream strings: none detected

## app/entry.client.tsx

- Source lines: 33
- Detected named exports: none; may be a default export
- Local imports: none detected
- Browser request/stream strings: none detected

## app/entry.server.tsx

- Source lines: 141
- Detected named exports: handleRequest
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/useAccessibility.ts

- Source lines: 198
- Detected named exports: ScreenReaderAnnouncement, SkipToContent, a11yUtils, useFocusTrap, useHighContrast, useKeyboardNavigation, useReducedMotion, useScreenReader
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/useBrowserNotifications.ts

- Source lines: 55
- Detected named exports: useBrowserNotifications
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/useFavorites.ts

- Source lines: 127
- Detected named exports: useFavorites
- Local imports: none detected
- Browser request/stream strings: `/api/wishlist-toggle`, `/dashboard/favorites`

## app/hooks/useImageCompression.ts

- Source lines: 84
- Detected named exports: useImageCompression
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/useKeyboardHeight.ts

- Source lines: 57
- Detected named exports: useKeyboardHeight
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/useNetwork.ts

- Source lines: 186
- Detected named exports: useImageOptimization, useNetwork, useOfflineSync, usePerformanceMonitor
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/useNotificationsStream.ts

- Source lines: 56
- Detected named exports: useNotificationsStream
- Local imports: none detected
- Browser request/stream strings: `/api/notifications/stream`

## app/hooks/useOfflineQueue.ts

- Source lines: 122
- Detected named exports: useOfflineQueue
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/usePresence.ts

- Source lines: 42
- Detected named exports: usePresence
- Local imports: none detected
- Browser request/stream strings: none detected

## app/hooks/useRealTimeChat.ts

- Source lines: 191
- Detected named exports: useRealTimeChat
- Local imports: none detected
- Browser request/stream strings: `/api/chat.send`, `/api/chat.stream`, `/api/chat/typing`

## app/root.tsx

- Source lines: 178
- Detected named exports: App, links, loader, meta
- Local imports: ~/components/chat/FloatingChatButton, ~/components/common/ErrorBoundary, ~/components/common/LoadingStates, ~/components/common/SEOHead, ~/components/layout/navigation/NavBarWithAuth, ~/hooks/useAccessibility, ~/hooks/useNetwork, ~/lib/auth/auth.server, ~/styles/shared.css, ~/tailwind.css
- Browser request/stream strings: none detected
