---
tags: [findotrip, inventory]
status: static-analysis
---

# Complete active Prisma schema

Source: `prisma/schema.prisma`. Block-commented legacy models are excluded. MongoDB collections use Prisma model names unless `@@map` overrides them. Relations are Prisma declarations; MongoDB does not automatically provide relational foreign-key enforcement. This inventory preserves fields, defaults, relation annotations, and indexes.

## Enum UserRole

```prisma
enum UserRole {
  CUSTOMER
  PROPERTY_OWNER
  VEHICLE_OWNER
  TOUR_GUIDE
  SUPER_ADMIN
}
```

## Enum BookingStatus

```prisma
enum BookingStatus {
  PENDING
  CONFIRMED
  CANCELLED
  COMPLETED
  REFUNDED
  NO_SHOW
}
```

## Enum PropertyType

```prisma
enum PropertyType {
  HOTEL
  APARTMENT
  VILLA
  LODGE
  HOSTEL
  RESORT
  GUESTHOUSE
  BOUTIQUE_HOTEL
  SERVICED_APARTMENT
}
```

## Enum VehicleType

```prisma
enum VehicleType {
  CAR
  SUV
  VAN
  BUS
  MOTORCYCLE
  BOAT
  YACHT
  BICYCLE
  RICKSHAW
  LUXURY_CAR
}
```

## Enum TourType

```prisma
enum TourType {
  CITY_TOUR
  ADVENTURE
  CULTURAL
  FOOD_TOUR
  NATURE
  HISTORICAL
  RELIGIOUS
  PHOTOGRAPHY
  SHOPPING
  NIGHTLIFE
}
```

## Enum ApprovalStatus

```prisma
enum ApprovalStatus {
  PENDING
  APPROVED
  REJECTED
  UNDER_REVIEW
  REQUIRES_CHANGES
}
```

## Enum ServiceType

```prisma
enum ServiceType {
  PROPERTY
  VEHICLE
  TOUR
  PROFILE_UPDATE
  PRICING_CHANGE
  NEW_LISTING
}
```

## Enum PaymentStatus

```prisma
enum PaymentStatus {
  PENDING
  COMPLETED
  FAILED
  REFUNDED
  PARTIALLY_REFUNDED
}
```

## Enum PaymentMethod

```prisma
enum PaymentMethod {
  CREDIT_CARD
  DEBIT_CARD
  BANK_TRANSFER
  MOBILE_WALLET
  CASH
  CRYPTO
}
```

## Enum DocumentType

```prisma
enum DocumentType {
  NATIONAL_ID
  PASSPORT
  DRIVING_LICENSE
  BUSINESS_LICENSE
  TAX_CERTIFICATE
  INSURANCE_DOCUMENT
  VEHICLE_REGISTRATION
  TOUR_GUIDE_LICENSE
}
```

## Enum NotificationType

```prisma
enum NotificationType {
  BOOKING_CONFIRMED
  BOOKING_CANCELLED
  PAYMENT_RECEIVED
  PAYMENT_FAILED
  REVIEW_RECEIVED
  MESSAGE_RECEIVED
  LISTING_APPROVED
  LISTING_REJECTED
  PROFILE_VERIFIED
  SYSTEM_ANNOUNCEMENT
  SUPPORT_TICKET_CREATED
  SUPPORT_TICKET_UPDATED
  SUPPORT_MESSAGE_RECEIVED
  SUPPORT_TICKET_RESOLVED
}
```

## Enum SupportTicketStatus

```prisma
enum SupportTicketStatus {
  NEW
  IN_PROGRESS
  WAITING
  RESOLVED
  CLOSED
  ESCALATED
}
```

## Enum SupportTicketPriority

```prisma
enum SupportTicketPriority {
  LOW
  NORMAL
  HIGH
  URGENT
}
```

## Enum SupportTicketCategory

```prisma
enum SupportTicketCategory {
  ACCOUNT_ISSUES
  APPROVAL_QUESTIONS
  TECHNICAL_SUPPORT
  PAYMENT_ISSUES
  POLICY_QUESTIONS
  FEATURE_REQUEST
  BUG_REPORT
  OTHER
}
```

## Enum CommissionStatus

```prisma
enum CommissionStatus {
  PENDING
  CALCULATED
  PAID
  DISPUTED
}
```

## Enum PriceAdjustmentType

```prisma
enum PriceAdjustmentType {
  PERCENTAGE_INCREASE
  PERCENTAGE_DECREASE
  FIXED_INCREASE
  FIXED_DECREASE
  FIXED_PRICE
}
```

## Enum DiscountType

```prisma
enum DiscountType {
  EARLY_BIRD
  LAST_MINUTE
  LONG_STAY
  WEEKLY
  MONTHLY
  CUSTOM
}
```

## Enum ConversationType

```prisma
enum ConversationType {
  CUSTOMER_PROVIDER
  PROVIDER_ADMIN
  CUSTOMER_ADMIN
  GROUP_CHAT
  SUPPORT_TICKET
}
```

## Enum MessageType

```prisma
enum MessageType {
  TEXT
  IMAGE
  FILE
  SYSTEM
  NOTIFICATION
  REPLY
}
```

## Enum ChatStatus

```prisma
enum ChatStatus {
  ACTIVE
  INACTIVE
  ARCHIVED
  BLOCKED
}
```

## Enum NotificationPriority

```prisma
enum NotificationPriority {
  LOW
  NORMAL
  HIGH
  URGENT
}
```

## Enum MessageStatus

```prisma
enum MessageStatus {
  SENT
  DELIVERED
  READ
  FAILED
}
```

## User

```prisma
model User {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  email       String   @unique
  password    String
  name        String
  role        UserRole @default(CUSTOMER)
  phone       String?
  avatar      String?
  verified    Boolean  @default(false)
  active      Boolean  @default(true)
  lastLogin   DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  profileCompleted Boolean @default(false)
  onboardingStep   Int     @default(0)

  emailNotifications    Boolean @default(true)
  smsNotifications     Boolean @default(false)
  pushNotifications    Boolean @default(true)

  twoFactorEnabled     Boolean @default(false)
  twoFactorSecret      String?
  loginAttempts        Int     @default(0)
  lockedUntil          DateTime?



  customerProfile    CustomerProfile?
  propertyOwner      PropertyOwner?
  vehicleOwner       VehicleOwner?
  tourGuide          TourGuide?
  superAdmin         SuperAdmin?




  propertyBookings   PropertyBooking[]
  vehicleBookings    VehicleBooking[]
  tourBookings       TourBooking[]

  reviews            Review[]

  wishlists          Wishlist[]

  payments           Payment[]

  notifications      Notification[]




  documents          Document[]

  analytics          Analytics[]

  commissions        Commission[]

  payouts            Payout[]

  passwordResetTokens PasswordResetToken[]

  totalBookings     Int @default(0)




  supportTicketsCreated SupportTicket[] @relation("SupportTicketProvider")

  supportTicketsAssigned SupportTicket[] @relation("SupportTicketAssigned")

  supportMessagesSent SupportMessage[] @relation("SupportMessageSender")

  responseTemplatesCreated ResponseTemplate[] @relation("TemplateCreator")

  broadcastsCreated SupportBroadcast[] @relation("BroadcastCreator")






  performanceScores PerformanceScore[] @relation("PerformanceScoreProvider")









  messagesSent Message[] @relation("MessageSender")

  chatNotifications ChatNotification[] @relation("ChatNotificationUser")



  hasUnreadMessages Boolean @default(false)
  lastActiveAt DateTime?

  chatSettings    String?
  privacySettings String?
  appearanceSettings String?




  blockedUsers     UserBlock[] @relation("UserBlocker")
  blockedBy        UserBlock[] @relation("UserBlocked")

  userFlags        UserFlag[] @relation("UserFlagged")
  userViolations   UserViolation[] @relation("UserViolated")
  violationsIssued UserViolation[] @relation("ViolationAdmin")

  abuseReportsFiled    AbuseReport[] @relation("AbuseReporter")
  abuseReportsReceived AbuseReport[] @relation("AbuseReported")

  chatAuditLogs    ChatAuditLog[] @relation("AuditLogUser")
  generalAuditLogs AuditLog[] @relation("GeneralAuditLogUser")

  errorLogs        ErrorLog[] @relation("ErrorLogUser")
  activityLogs     ActivityLog[] @relation("ActivityLogUser")
  emailTemplates   EmailTemplate[] @relation("EmailTemplateCreator")
  jobsCreated      Job[] @relation("JobCreator")

  @@index([role])
  @@index([verified])
  @@index([active])
}
```

## PlatformSettings

```prisma
model PlatformSettings {
  id                 String   @id @default("default") @map("_id") @db.ObjectId
  platformName       String
  platformDescription String?
  platformLogo       String?
  platformFavicon    String?
  defaultCurrency    String   @default("USD")
  defaultLanguage    String   @default("en")
  timezone           String   @default("UTC")
  dateFormat         String   @default("MM/DD/YYYY")
  timeFormat         String   @default("12h")
  commissionRate     Float    @default(10.0)
  taxRate            Float    @default(0.0)
  supportEmail       String?
  supportPhone       String?
  supportHours       String?
  termsOfService     String?
  privacyPolicy      String?
  refundPolicy       String?
  cancellationPolicy String?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt
}
```

## PaymentGateway

```prisma
model PaymentGateway {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  type        String   // e.g., "stripe", "paypal", "razorpay"
  isActive    Boolean  @default(true)
  isPrimary   Boolean  @default(false)
  isBackup    Boolean  @default(false)
  testMode    Boolean  @default(false)
  apiKey      String?
  secretKey   String?
  webhookSecret String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  @@index([type])
  @@index([isActive])
  @@index([isPrimary])
}
```

## AcceptedPaymentMethod

```prisma
model AcceptedPaymentMethod {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  type      String   @unique // "credit_card", "paypal", "apple_pay", etc.
  isEnabled Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@index([isEnabled])
}
```

## FeatureToggle

```prisma
model FeatureToggle {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  description String?
  category    String   // "booking", "social", "communication", "marketing", "payment"
  isEnabled   Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  @@index([category])
  @@index([isEnabled])
}
```

## PlatformLimit

```prisma
model PlatformLimit {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  name        String
  description String?
  category    String   // "user", "service", "content"
  value       Int
  unit        String   // "properties", "vehicles", "tours", "images", "characters"
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  @@index([category])
}
```

## MaintenanceMode

```prisma
model MaintenanceMode {
  id               String   @id @default(auto()) @map("_id") @db.ObjectId
  isEnabled        Boolean  @default(false)
  message          String?
  estimatedEndTime DateTime?
  startedBy        String?  @db.ObjectId
  endedBy          String?  @db.ObjectId
  endedAt          DateTime?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  @@index([isEnabled])
}
```

## CustomerProfile

```prisma
model CustomerProfile {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId



  userId      String   @unique @db.ObjectId
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  firstName   String
  lastName    String
  dateOfBirth DateTime?
  gender      String?
  nationality String?

  alternatePhone    String?
  emergencyContact  String?
  emergencyPhone    String?

  address     String?
  city        String?
  state       String?
  country     String?
  postalCode  String?

  preferredLanguage String @default("en")
  currency          String @default("PKR")
  dietaryRestrictions String[]
  accessibility     String[]

  travelStyle       String? // luxury, budget, adventure, family
  groupSize         Int?
  budgetRange       String?

  loyaltyPoints     Int @default(0)
  membershipTier    String @default("BRONZE") // BRONZE, SILVER, GOLD, PLATINUM

  totalBookings     Int @default(0)
  totalSpent        Float @default(0)
  averageRating     Float @default(0)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([membershipTier])
  @@index([city, country])
}
```

## PropertyOwner

```prisma
model PropertyOwner {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId



  userId      String   @unique @db.ObjectId
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  businessName        String
  businessType        String // individual, company, chain
  businessLicense     String?
  taxId               String?

  businessPhone       String
  businessEmail       String
  businessAddress     String
  businessCity        String
  businessState       String
  businessCountry     String
  businessPostalCode  String

  bankName            String?
  accountNumber       String?
  routingNumber       String?
  paypalEmail         String?

  verified            Boolean @default(false)
  verificationLevel   String @default("BASIC") // BASIC, VERIFIED, PREMIUM
  documentsSubmitted  String[]

  totalProperties     Int @default(0)
  totalBookings       Int @default(0)
  totalRevenue        Float @default(0)
  averageRating       Float @default(0)
  responseRate        Float @default(0)
  responseTime        Int @default(0) // in minutes

  instantBooking      Boolean @default(false)
  autoAcceptBookings  Boolean @default(false)
  cancellationPolicy  String @default("MODERATE")
  checkInTime         String @default("15:00")
  checkOutTime        String @default("11:00")



  properties          Property[]



  commissions         Commission[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([verified])
  @@index([businessCity, businessCountry])
}
```

## VehicleOwner

```prisma
model VehicleOwner {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId



  userId      String   @unique @db.ObjectId
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  businessName        String
  businessType        String // individual, company, fleet
  businessLicense     String?
  transportLicense    String?
  insuranceProvider   String
  insurancePolicy     String
  insuranceExpiry     DateTime

  businessPhone       String
  businessEmail       String
  businessAddress     String
  businessCity        String
  businessState       String
  businessCountry     String

  drivingLicense      String
  licenseExpiry       DateTime
  drivingExperience   Int // years
  languages           String[]

  bankName            String?
  accountNumber       String?
  routingNumber       String?

  verified            Boolean @default(false)
  verificationLevel   String @default("BASIC")
  documentsSubmitted  String[]
  backgroundCheck     Boolean @default(false)

  totalVehicles       Int @default(0)
  activeVehicles      Int @default(0)
  vehicleTypes        String[]

  totalBookings       Int @default(0)
  totalRevenue        Float @default(0)
  averageRating       Float @default(0)
  completionRate      Float @default(0)
  onTimeRate          Float @default(0)

  serviceAreas        String[]
  maxDistance         Int @default(100) // km

  instantBooking      Boolean @default(false)
  airportPickup       Boolean @default(false)
  longDistanceTrips   Boolean @default(false)



  vehicles            Vehicle[]



  commissions         Commission[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([verified])
  @@index([businessCity, businessCountry])
  @@index([serviceAreas])
}
```

## TourGuide

```prisma
model TourGuide {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId



  userId      String   @unique @db.ObjectId
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  firstName           String
  lastName            String
  dateOfBirth         DateTime
  nationality         String

  guideLicense        String?
  licenseExpiry       DateTime?
  yearsOfExperience   Int
  languages           String[]
  specializations     String[]
  certifications      String[]

  businessPhone       String?
  businessEmail       String?

  serviceAreas        String[]
  maxGroupSize        Int @default(10)
  minGroupSize        Int @default(1)
  pricePerPerson      Float
  pricePerGroup       Float?

  availableDays       String[] // ["MONDAY", "TUESDAY", ...]
  workingHours        String   // "09:00-18:00"
  advanceBooking      Int @default(24) // hours

  verified            Boolean @default(false)
  verificationLevel   String @default("BASIC")
  documentsSubmitted  String[]
  backgroundCheck     Boolean @default(false)

  totalTours          Int @default(0)
  totalBookings       Int @default(0)
  totalRevenue        Float @default(0)
  averageRating       Float @default(0)
  repeatCustomers     Int @default(0)

  bankName            String?
  accountNumber       String?
  routingNumber       String?



  tours               Tour[]



  commissions         Commission[]



  tourBookings        TourBooking[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([verified])
  @@index([serviceAreas])
  @@index([languages])
  @@index([specializations])
}
```

## SuperAdmin

```prisma
model SuperAdmin {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId



  userId      String   @unique @db.ObjectId
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  adminLevel          String @default("ADMIN") // ADMIN, SUPER_ADMIN, MODERATOR
  department          String?
  employeeId          String?

  permissions         String[]
  canApproveListings  Boolean @default(false)
  canManageUsers      Boolean @default(false)
  canViewFinancials   Boolean @default(false)
  canManageContent    Boolean @default(false)
  canAccessAnalytics  Boolean @default(false)

  lastActiveAt        DateTime?
  actionsPerformed    Int @default(0)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([adminLevel])
}
```

## Property

```prisma
model Property {
  id            String       @id @default(auto()) @map("_id") @db.ObjectId
  name          String
  description   String
  type          PropertyType

  address       String
  city          String
  state         String?
  country       String
  postalCode    String?
  latitude      Float?
  longitude     Float?
  neighborhood  String?
  landmarks     String[]

  maxGuests     Int
  bedrooms      Int
  bathrooms     Int
  beds          Int?
  area          Float? // in square meters
  floor         Int?
  totalFloors   Int?

  starRating    Int? // 1-5 stars for hotel classification
  totalRooms    Int @default(0) // Total number of room units
  propertyFacilities String[] // General facilities like restaurant, gym, pool

  basePrice     Float
  cleaningFee   Float @default(0)
  serviceFee    Float @default(0)
  taxRate       Float @default(0)
  currency      String @default("PKR")

  weekendPricing    Float? // multiplier for weekends
  monthlyDiscount   Float @default(0) // percentage
  weeklyDiscount    Float @default(0) // percentage


  images        String[]
  videos        String[]
  virtualTour   String?
  floorPlan     String?
  mainImage     String? // Primary display image

  amenities     String[]
  safetyFeatures String[]
  accessibility  String[]
  houseRules     String[]

  available     Boolean @default(true)
  instantBook   Boolean @default(false)
  minStay       Int @default(1)
  maxStay       Int @default(365)
  advanceNotice Int @default(0) // hours

  checkInTime   String @default("15:00")
  checkOutTime  String @default("11:00")
  selfCheckIn   Boolean @default(false)
  cancellationPolicy String? // Flexible, Moderate, Strict

  isFeatured    Boolean @default(false)
  isVerified    Boolean @default(false)
  slug          String? // URL-friendly identifier



  ownerId       String   @db.ObjectId
  owner         PropertyOwner @relation(fields: [ownerId], references: [id], onDelete: Cascade)

  coHosts       String[] @db.ObjectId

  approvalStatus ApprovalStatus @default(PENDING)
  approvedBy     String? @db.ObjectId
  approvedAt     DateTime?
  rejectionReason String?

  rating        Float   @default(0)
  reviewCount   Int     @default(0)
  totalBookings Int     @default(0)
  viewCount     Int     @default(0)
  favoriteCount Int     @default(0)



  bookings      PropertyBooking[]
  reviews       Review[]
  unavailableDates UnavailableDate[]

  roomTypes     RoomType[]



  seasonalPricing SeasonalPricing[]
  eventPricing    SpecialEventPricing[]
  discounts       DiscountRule[]

  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([city, country])
  @@index([type])
  @@index([basePrice])
  @@index([ownerId])
  @@index([approvalStatus])
  @@index([available])
  @@index([rating])
}
```

## RoomType

```prisma
model RoomType {
  id             String    @id @default(auto()) @map("_id") @db.ObjectId
  propertyId     String    @db.ObjectId
  property       Property  @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  name           String    // e.g., "Deluxe King Room", "Standard Twin", "Executive Suite"
  description    String    // Detailed room description

  maxOccupancy   Int       // Maximum guests allowed
  adults         Int       // Recommended number of adults
  children       Int @default(0) // Max children allowed

  bedType        String    // "King", "Queen", "Twin", "Double"
  numberOfBeds   Int       // How many beds in the room
  bedConfiguration String  // "1 King Bed" or "2 Twin Beds"

  roomSize       Float?    // In square meters or feet
  roomSizeUnit   String @default("sqm") // "sqm" or "sqft"
  floor          String?   // "3rd Floor", "Ground Floor"
  view           String?   // "Ocean View", "City View", "Garden View"

  images         String[]  // Room-specific images
  mainImage      String?   // Primary room image

  amenities      String[]  // ["Private Bathroom", "Balcony", "Mini Bar", "Safe"]
  features       String[]  // ["Air Conditioning", "Flat Screen TV", "Coffee Maker"]

  basePrice      Float     // Price per night
  currency       String @default("PKR")
  weekendPrice   Float?    // Different price for weekends

  totalUnits     Int       // How many rooms of this type exist (e.g., 10 Deluxe Rooms)
  available      Boolean   @default(true)

  discountPercent Float?   // 0-100
  specialOffer   String?   // "Early Bird Discount", "Long Stay Offer"

  smokingAllowed Boolean @default(false)
  petsAllowed    Boolean @default(false)

  bookedCount    Int       @default(0)
  rating         Float     @default(0)
  reviewCount    Int       @default(0)

  bookings       PropertyBooking[]
  inventories    RoomInventoryDaily[]



  availability    RoomAvailability[] @relation("RoomAvailability")
  seasonalPricing SeasonalPricing[] @relation("SeasonalPricing")
  eventPricing    SpecialEventPricing[] @relation("EventPricing")
  discounts       DiscountRule[] @relation("DiscountRule")

  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  @@index([propertyId])
  @@index([available])
  @@index([basePrice])
  @@index([propertyId, available])
}
```

## RoomInventoryDaily

```prisma
model RoomInventoryDaily {
  id          String    @id @default(auto()) @map("_id") @db.ObjectId
  roomTypeId  String    @db.ObjectId
  roomType    RoomType  @relation(fields: [roomTypeId], references: [id], onDelete: Cascade)

  date        DateTime
  available   Int       // available rooms for this date
  blocked     Int       @default(0)
  note        String?

  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@index([roomTypeId])
}
```

## RoomAvailability

```prisma
model RoomAvailability {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  roomTypeId      String   @db.ObjectId
  roomType        RoomType @relation("RoomAvailability", fields: [roomTypeId], references: [id], onDelete: Cascade)

  date            DateTime @db.Date // Specific date

  isAvailable     Boolean  @default(true)
  availableUnits  Int      // How many rooms available on this date

  customPrice     Float?   // If set, overrides basePrice

  reason          String?  // "Maintenance", "Holiday Pricing", "Peak Season"
  notes           String?  // Admin notes

  minStay         Int?     // Minimum nights required if booking this date
  maxStay         Int?     // Maximum nights allowed

  createdBy       String   @db.ObjectId // Property owner or admin

  @@unique([roomTypeId, date]) // One record per room per date (creates index automatically)
  @@index([date, isAvailable])
}
```

## SeasonalPricing

```prisma
model SeasonalPricing {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  roomTypeId      String?  @db.ObjectId
  roomType        RoomType? @relation("SeasonalPricing", fields: [roomTypeId], references: [id], onDelete: Cascade)

  propertyId      String?  @db.ObjectId
  property        Property? @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  name            String   // "Summer Peak", "Holiday Season", "Winter Low"
  startDate       DateTime
  endDate         DateTime

  priceAdjustment PriceAdjustmentType
  adjustmentValue Float    // Percentage or fixed amount

  daysOfWeek      Int[]    // [0,1,2,3,4,5,6] for Sun-Sat, empty = all days

  minStay         Int?
  maxStay         Int?

  isActive        Boolean  @default(true)
  priority        Int      @default(0) // Higher priority rules apply first

  @@index([roomTypeId, startDate, endDate])
  @@index([propertyId, startDate, endDate])
}
```

## SpecialEventPricing

```prisma
model SpecialEventPricing {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  propertyId      String   @db.ObjectId
  property        Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  roomTypeId      String?  @db.ObjectId
  roomType        RoomType? @relation("EventPricing", fields: [roomTypeId], references: [id], onDelete: Cascade)

  eventName       String   // "New Year's Eve", "Super Bowl Weekend", "Christmas"
  startDate       DateTime
  endDate         DateTime

  priceMultiplier Float    // 1.5 = 50% increase, 2.0 = double price

  minStay         Int?     // Often require minimum stay for events

  isActive        Boolean  @default(true)

  @@index([propertyId, startDate, endDate])
  @@index([roomTypeId, startDate, endDate])
}
```

## DiscountRule

```prisma
model DiscountRule {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  propertyId      String   @db.ObjectId
  property        Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  roomTypeId      String?  @db.ObjectId
  roomType        RoomType? @relation("DiscountRule", fields: [roomTypeId], references: [id], onDelete: Cascade)

  type            DiscountType // EARLY_BIRD, LAST_MINUTE, LONG_STAY, WEEKLY, MONTHLY

  daysInAdvance   Int?     // For early bird (e.g., 30 days)
  daysBeforeCheckIn Int?   // For last minute (e.g., 3 days)
  minNights       Int?     // Minimum stay to qualify

  discountPercent Float    // 10 = 10% off

  validFrom       DateTime?
  validUntil      DateTime?

  isActive        Boolean  @default(true)

  @@index([propertyId, isActive])
  @@index([roomTypeId, isActive])
}
```

## Vehicle

```prisma
model Vehicle {
  id              String      @id @default(auto()) @map("_id") @db.ObjectId
  name            String
  brand           String
  model           String
  year            Int
  type            VehicleType
  category        String // economy, luxury, premium, etc.
  description     String

  seats           Int
  doors           Int?
  transmission    String // manual, automatic, CVT
  fuelType        String // petrol, diesel, electric, hybrid
  engineSize      String?
  mileage         Float? // km per liter
  color           String?

  basePrice       Float // per day
  hourlyRate      Float?
  weeklyRate      Float?
  monthlyRate     Float?
  currency        String @default("PKR")

  securityDeposit Float @default(0)
  insuranceFee    Float @default(0)
  driverFee       Float @default(0) // if driver included
  fuelPolicy      String @default("FULL_TO_FULL") // FULL_TO_FULL, SAME_TO_SAME

  images          String[]
  videos          String[]
  documents       String[] // registration, insurance docs

  features        String[]
  safetyFeatures  String[]
  entertainment   String[]
  comfort         String[]

  location        String
  city            String
  state           String?
  country         String
  latitude        Float?
  longitude       Float?
  serviceRadius   Int @default(50) // km

  available       Boolean @default(true)
  instantBook     Boolean @default(false)
  minRentalHours  Int @default(24)
  maxRentalDays   Int @default(30)
  advanceNotice   Int @default(2) // hours

  licensePlate    String  @unique
  registrationNo  String
  insurancePolicy String
  insuranceExpiry DateTime
  lastService     DateTime?
  nextService     DateTime?

  driverIncluded  Boolean @default(false)
  driverRequired  Boolean @default(false)
  driverLanguages String[]



  ownerId         String   @db.ObjectId
  owner           VehicleOwner @relation(fields: [ownerId], references: [id], onDelete: Cascade)

  approvalStatus  ApprovalStatus @default(PENDING)
  approvedBy      String? @db.ObjectId
  approvedAt      DateTime?
  rejectionReason String?

  rating          Float   @default(0)
  reviewCount     Int     @default(0)
  totalBookings   Int     @default(0)
  totalKilometers Float   @default(0)
  viewCount       Int     @default(0)
  favoriteCount   Int     @default(0)



  bookings        VehicleBooking[]
  reviews         Review[]
  unavailableDates UnavailableDate[]
  maintenanceRecords MaintenanceRecord[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([city, country])
  @@index([type])
  @@index([basePrice])
  @@index([ownerId])
  @@index([approvalStatus])
  @@index([available])
  @@index([rating])
}
```

## Tour

```prisma
model Tour {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  title           String
  description     String
  type            TourType
  category        String // adventure, cultural, food, etc.

  duration        Int // in hours
  groupSize       Int
  minGroupSize    Int @default(1)
  maxGroupSize    Int
  difficulty      String // easy, moderate, challenging
  ageRestriction  String? // "18+", "all ages", etc.

  city            String
  state           String?
  country         String
  meetingPoint    String
  endPoint        String?
  latitude        Float?
  longitude       Float?

  pricePerPerson  Float
  pricePerGroup   Float?
  currency        String @default("PKR")

  inclusions      String[]
  exclusions      String[]
  requirements    String[]
  recommendations String[]

  images          String[]
  videos          String[]
  itinerary       Json? // detailed day-by-day itinerary

  available       Boolean @default(true)
  instantBook     Boolean @default(false)
  advanceBooking  Int @default(24) // hours

  availableDays   String[] // ["MONDAY", "TUESDAY", ...]
  timeSlots       String[] // ["09:00", "14:00", ...]
  seasonalAvailability Json?

  languages       String[]



  guideId         String   @db.ObjectId
  guide           TourGuide @relation(fields: [guideId], references: [id], onDelete: Cascade)

  approvalStatus  ApprovalStatus @default(PENDING)
  approvedBy      String? @db.ObjectId
  approvedAt      DateTime?
  rejectionReason String?

  rating          Float   @default(0)
  reviewCount     Int     @default(0)
  totalBookings   Int     @default(0)
  viewCount       Int     @default(0)
  favoriteCount   Int     @default(0)



  bookings        TourBooking[]
  reviews         Review[]
  unavailableDates UnavailableDate[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([city, country])
  @@index([type])
  @@index([pricePerPerson])
  @@index([guideId])
  @@index([approvalStatus])
  @@index([available])
  @@index([rating])
}
```

## PropertyBooking

```prisma
model PropertyBooking {
  id              String        @id @default(auto()) @map("_id") @db.ObjectId
  bookingNumber   String        @unique

  checkIn         DateTime
  checkOut        DateTime
  numberOfNights  Int           // Calculated: checkOut - checkIn
  guests          Int
  adults          Int
  children        Int @default(0)
  infants         Int @default(0)

  numberOfRooms   Int @default(1) // How many rooms of this type
  roomRate        Float?        // Price per night per room

  basePrice       Float         // Total base price (roomRate × nights × rooms)
  cleaningFee     Float @default(0)
  serviceFee      Float @default(0)
  taxes           Float @default(0)
  discounts       Float @default(0)
  totalPrice      Float         // Final total amount
  currency        String @default("PKR")

  status          BookingStatus @default(PENDING)
  paymentStatus   PaymentStatus @default(PENDING)

  guestName       String
  guestEmail      String
  guestPhone      String
  specialRequests String?

  checkInTime     String?
  checkOutTime    String?
  actualCheckIn   DateTime?
  actualCheckOut  DateTime?

  cancelledAt     DateTime?
  cancellationReason String?
  refundAmount    Float?

  confirmationCode String?       // Unique booking confirmation code



  userId          String @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  propertyId      String @db.ObjectId
  property        Property @relation(fields: [propertyId], references: [id], onDelete: Cascade)

  roomTypeId      String? @db.ObjectId
  roomType        RoomType? @relation(fields: [roomTypeId], references: [id])

  conversationId String? @db.ObjectId
  conversation Conversation? @relation("PropertyBookingConversation", fields: [conversationId], references: [id])






  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([propertyId])
  @@index([roomTypeId])
  @@index([status])
  @@index([checkIn, checkOut])
}
```

## VehicleBooking

```prisma
model VehicleBooking {
  id              String        @id @default(auto()) @map("_id") @db.ObjectId
  bookingNumber   String        @unique

  startDate       DateTime
  endDate         DateTime
  pickupTime      String
  returnTime      String

  pickupLocation  String
  returnLocation  String
  pickupLatitude  Float?
  pickupLongitude Float?
  returnLatitude  Float?
  returnLongitude Float?

  driverRequired  Boolean @default(false)
  driverIncluded  Boolean @default(false)
  driverName      String?
  driverPhone     String?

  basePrice       Float
  driverFee       Float @default(0)
  insuranceFee    Float @default(0)
  securityDeposit Float @default(0)
  extraFees       Float @default(0)
  totalPrice      Float
  currency        String @default("PKR")

  status          BookingStatus @default(PENDING)
  paymentStatus   PaymentStatus @default(PENDING)

  renterName      String
  renterEmail     String
  renterPhone     String
  licenseNumber   String
  licenseExpiry   DateTime

  estimatedKm     Float?
  actualKm        Float?
  fuelLevel       String? // full, half, quarter, empty
  vehicleCondition String?

  specialRequests String?
  additionalEquipment String[]

  cancelledAt     DateTime?
  cancellationReason String?
  refundAmount    Float?



  userId          String @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  vehicleId       String @db.ObjectId
  vehicle         Vehicle @relation(fields: [vehicleId], references: [id], onDelete: Cascade)

  conversationId String? @db.ObjectId
  conversation Conversation? @relation("VehicleBookingConversation", fields: [conversationId], references: [id])






  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([vehicleId])
  @@index([status])
  @@index([startDate, endDate])
}
```

## TourBooking

```prisma
model TourBooking {
  id              String        @id @default(auto()) @map("_id") @db.ObjectId
  bookingNumber   String        @unique

  tourDate        DateTime
  timeSlot        String
  participants    Int
  adults          Int
  children        Int @default(0)

  pricePerPerson  Float
  childDiscount   Float @default(0)
  groupDiscount   Float @default(0)
  extraFees       Float @default(0)
  totalPrice      Float
  currency        String @default("PKR")

  status          BookingStatus @default(PENDING)
  paymentStatus   PaymentStatus @default(PENDING)

  leadTravelerName String
  leadTravelerEmail String
  leadTravelerPhone String

  participantNames String[]
  participantAges  Int[]
  dietaryRequirements String[]
  accessibilityNeeds String[]

  meetingPoint    String
  meetingTime     String
  actualMeetingTime DateTime?

  specialRequests String?
  language        String @default("en")

  cancelledAt     DateTime?
  cancellationReason String?
  refundAmount    Float?



  userId          String @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  tourId          String @db.ObjectId
  tour            Tour @relation(fields: [tourId], references: [id], onDelete: Cascade)

  guideId         String @db.ObjectId
  guide           TourGuide @relation(fields: [guideId], references: [id], onDelete: Cascade)

  conversationId String? @db.ObjectId
  conversation Conversation? @relation("TourBookingConversation", fields: [conversationId], references: [id])






  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([tourId])
  @@index([guideId])
  @@index([status])
  @@index([tourDate])
}
```

## Payment

```prisma
model Payment {
  id              String        @id @default(auto()) @map("_id") @db.ObjectId
  amount          Float
  currency        String        @default("PKR")
  method          PaymentMethod
  transactionId   String        @unique
  status          PaymentStatus @default(PENDING)

  paymentGateway  String? // stripe, paypal, razorpay, etc.
  gatewayResponse Json?
  failureReason   String?

  refundAmount    Float?
  refundReason    String?
  refundedAt      DateTime?

  paidAt          DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt



  userId          String @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  bookingId       String @db.ObjectId
  bookingType     String // "property", "vehicle", "tour"

  @@index([status])
  @@index([userId])
  @@index([bookingId, bookingType])
}
```

## Commission

```prisma
model Commission {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  amount          Float
  percentage      Float
  currency        String @default("PKR")
  status          CommissionStatus @default(PENDING)

  bookingId       String @db.ObjectId
  bookingType     String // "property", "vehicle", "tour"
  serviceId       String @db.ObjectId
  serviceType     String // "property", "vehicle", "tour"



  userId          String @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  propertyOwnerId String? @db.ObjectId
  propertyOwner   PropertyOwner? @relation(fields: [propertyOwnerId], references: [id], onDelete: Cascade)

  vehicleOwnerId  String? @db.ObjectId
  vehicleOwner    VehicleOwner? @relation(fields: [vehicleOwnerId], references: [id], onDelete: Cascade)

  tourGuideId     String? @db.ObjectId
  tourGuide       TourGuide? @relation(fields: [tourGuideId], references: [id], onDelete: Cascade)

  payoutId        String? @db.ObjectId
  payout          Payout? @relation(fields: [payoutId], references: [id])

  calculatedAt    DateTime @default(now())
  paidAt          DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([bookingId, bookingType])
  @@index([status])
  @@index([calculatedAt])
}
```

## Payout

```prisma
model Payout {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  amount          Float
  currency        String @default("PKR")
  status          PaymentStatus @default(PENDING)



  userId          String @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  propertyOwnerId String? @db.ObjectId
  vehicleOwnerId  String? @db.ObjectId
  tourGuideId     String? @db.ObjectId

  commissions     Commission[]

  paymentMethod   PaymentMethod
  bankDetails     Json?
  transactionId   String?

  requestedAt     DateTime @default(now())
  processedAt     DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([status])
  @@index([requestedAt])
}
```

## Review

```prisma
model Review {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  rating          Int      // 1-5 stars
  title           String?
  comment         String

  cleanlinessRating    Int?
  accuracyRating       Int?
  communicationRating  Int?
  locationRating       Int?
  valueRating          Int?
  serviceRating        Int?

  pros            String[]
  cons            String[]
  images          String[]
  verified        Boolean @default(false)
  helpful         Int @default(0) // helpful votes

  userId          String   @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  reviewerName    String
  reviewerAvatar  String?
  stayDuration    Int? // for properties (nights)
  tripType        String? // business, leisure, family, etc.



  bookingId       String   @db.ObjectId
  bookingType     String   // "property", "vehicle", "tour"



  serviceId       String   @db.ObjectId
  serviceType     String   // "property", "vehicle", "tour"

  property        Property? @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  vehicle         Vehicle? @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  tour            Tour? @relation(fields: [serviceId], references: [id], onDelete: Cascade)

  ownerResponse   String?
  ownerResponseAt DateTime?

  flagged         Boolean @default(false)
  flagReason      String?
  moderatedBy     String? @db.ObjectId
  moderatedAt     DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([rating])
  @@index([serviceId, serviceType])
  @@index([verified])
  @@index([createdAt])
}
```

## Notification

```prisma
model Notification {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  type            NotificationType
  title           String
  message         String

  data            Json?    // additional data for the notification
  actionUrl       String?  // URL to navigate to when clicked



  userId          String   @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  userRole        UserRole

  read            Boolean @default(false)
  readAt          DateTime?

  emailSent       Boolean @default(false)
  smsSent         Boolean @default(false)
  pushSent        Boolean @default(false)

  priority        String @default("NORMAL") // LOW, NORMAL, HIGH, URGENT

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([read])
  @@index([type])
  @@index([createdAt])
}
```

## Wishlist

```prisma
model Wishlist {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  name            String   @default("My Favorites")
  description     String?



  userId          String   @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  propertyIds     String[] @db.ObjectId
  vehicleIds      String[] @db.ObjectId
  tourIds         String[] @db.ObjectId

  public          Boolean @default(false)
  shared          Boolean @default(false)
  sharedWith      String[] @db.ObjectId

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([public])
}
```

## UnavailableDate

```prisma
model UnavailableDate {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  startDate       DateTime
  endDate         DateTime
  reason          String?
  type            String   // "maintenance", "personal", "booked", "blocked"



  serviceId       String   @db.ObjectId
  serviceType     String   // "property", "vehicle", "tour"

  property        Property? @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  vehicle         Vehicle? @relation(fields: [serviceId], references: [id], onDelete: Cascade)
  tour            Tour? @relation(fields: [serviceId], references: [id], onDelete: Cascade)

  ownerId         String   @db.ObjectId

  recurring       Boolean @default(false)
  recurringPattern Json?   // for complex recurring patterns

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([serviceId, serviceType])
  @@index([startDate, endDate])
  @@index([ownerId])
}
```

## MaintenanceRecord

```prisma
model MaintenanceRecord {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId



  vehicleId       String   @db.ObjectId
  vehicle         Vehicle @relation(fields: [vehicleId], references: [id], onDelete: Cascade)

  type            String   // "routine", "repair", "inspection"
  description     String
  cost            Float
  currency        String @default("PKR")

  serviceProvider String
  serviceLocation String

  scheduledDate   DateTime
  completedDate   DateTime?
  nextServiceDue  DateTime?

  invoiceUrl      String?
  images          String[]
  notes           String?

  mileageAtService Float?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([vehicleId])
  @@index([scheduledDate])
  @@index([type])
}
```

## Document

```prisma
model Document {
  id              String       @id @default(auto()) @map("_id") @db.ObjectId
  type            DocumentType
  name            String
  originalName    String
  url             String
  size            Int
  mimeType        String

  documentNumber  String?
  expiryDate      DateTime?
  issueDate       DateTime?
  issuingAuthority String?

  verified        Boolean @default(false)
  verifiedBy      String? @db.ObjectId
  verifiedAt      DateTime?
  rejectionReason String?



  userId          String @db.ObjectId
  user            User @relation(fields: [userId], references: [id], onDelete: Cascade)

  userRole        UserRole

  relatedId       String? @db.ObjectId
  relatedType     String? // "property", "vehicle", "tour", "profile"

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([type])
  @@index([verified])
  @@index([relatedId, relatedType])
}
```

## Analytics

```prisma
model Analytics {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  type            String   // "booking", "view", "search", "conversion"
  entity          String   // "property", "vehicle", "tour"
  entityId        String   @db.ObjectId

  value           Float?
  count           Int @default(1)
  metadata        Json?



  userId          String? @db.ObjectId
  user            User? @relation(fields: [userId], references: [id], onDelete: Cascade)

  userRole        UserRole?
  sessionId       String?

  city            String?
  country         String?
  ipAddress       String?

  date            DateTime @default(now())
  hour            Int
  dayOfWeek       Int
  month           Int
  year            Int

  createdAt       DateTime @default(now())

  @@index([type, entity])
  @@index([entityId])
  @@index([date])
  @@index([userId])
}
```

## Coupon

```prisma
model Coupon {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  code            String   @unique
  name            String
  description     String?

  type            String   // "percentage", "fixed", "free_shipping"
  value           Float    // percentage or fixed amount
  maxDiscount     Float?   // maximum discount for percentage coupons
  minOrderValue   Float?   // minimum order value to apply

  validFrom       DateTime
  validUntil      DateTime
  usageLimit      Int?     // total usage limit
  usageCount      Int @default(0)
  userLimit       Int @default(1) // per user limit

  serviceTypes    String[] // ["property", "vehicle", "tour"]
  userRoles       UserRole[]
  cities          String[]

  active          Boolean @default(true)

  createdBy       String @db.ObjectId

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([active])
  @@index([validFrom, validUntil])
}
```

## PasswordResetToken

```prisma
model PasswordResetToken {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  token     String   @unique
  userId    String   @db.ObjectId
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  used      Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([userId])
  @@index([expiresAt])
}
```

## SupportTicket

```prisma
model SupportTicket {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  ticketNumber    String   @unique
  title           String
  description     String
  category        SupportTicketCategory
  priority        SupportTicketPriority @default(NORMAL)
  status          SupportTicketStatus @default(NEW)



  providerId      String   @db.ObjectId
  provider        User     @relation("SupportTicketProvider", fields: [providerId], references: [id], onDelete: Cascade)

  assignedToId    String?  @db.ObjectId
  assignedTo      User?    @relation("SupportTicketAssigned", fields: [assignedToId], references: [id])

  relatedServiceId String? @db.ObjectId
  relatedServiceType String? // "property", "vehicle", "tour"

  escalated       Boolean @default(false)
  escalatedAt     DateTime?
  escalatedBy     String? @db.ObjectId

  resolvedAt      DateTime?
  resolvedBy      String? @db.ObjectId
  resolution      String?
  satisfactionRating Int?

  internalNotes   String?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  lastMessageAt   DateTime @default(now())



  messages        SupportMessage[] @relation("SupportTicketMessages")

  @@index([providerId])
  @@index([assignedToId])
  @@index([status])
  @@index([priority])
  @@index([category])
  @@index([createdAt])
}
```

## SupportMessage

```prisma
model SupportMessage {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  content         String
  type            MessageType @default(TEXT)

  attachments     String[]



  ticketId        String   @db.ObjectId
  ticket          SupportTicket @relation("SupportTicketMessages", fields: [ticketId], references: [id], onDelete: Cascade)

  senderId        String   @db.ObjectId
  sender          User     @relation("SupportMessageSender", fields: [senderId], references: [id], onDelete: Cascade)

  isRead          Boolean @default(false)
  readAt          DateTime?

  templateId      String? @db.ObjectId
  template        ResponseTemplate? @relation(fields: [templateId], references: [id])

  systemData      Json?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([ticketId])
  @@index([senderId])
  @@index([createdAt])

  abuseReports    AbuseReport[] @relation("AbuseReportMessage")
}
```

## ResponseTemplate

```prisma
model ResponseTemplate {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  name            String
  title            String
  content           String
  category          SupportTicketCategory

  isActive         Boolean @default(true)
  usageCount       Int @default(0)



  createdById      String   @db.ObjectId
  createdBy        User     @relation("TemplateCreator", fields: [createdById], references: [id], onDelete: Cascade)

  messages         SupportMessage[]

  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  @@index([category])
  @@index([isActive])
  @@index([createdById])
}
```

## SupportBroadcast

```prisma
model SupportBroadcast {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  title           String
  message         String
  category        String?

  targetRoles     UserRole[]
  targetProviders String[] @db.ObjectId // Specific provider IDs

  isActive        Boolean @default(true)
  scheduledAt     DateTime?
  expiresAt       DateTime?



  createdById     String   @db.ObjectId
  createdBy       User     @relation("BroadcastCreator", fields: [createdById], references: [id], onDelete: Cascade)

  deliveredTo     String[] @db.ObjectId
  readBy          String[] @db.ObjectId

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([isActive])
  @@index([scheduledAt])
  @@index([createdById])
}
```

## SupportAnalytics

```prisma
model SupportAnalytics {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId

  date            DateTime @default(now())
  totalTickets    Int @default(0)
  resolvedTickets Int @default(0)
  avgResponseTime Int @default(0) // in minutes
  avgResolutionTime Int @default(0) // in minutes

  ticketsByCategory Json

  ticketsByPriority Json

  avgSatisfaction Float @default(0)
  totalRatings    Int @default(0)

  ticketsCreated  Int @default(0)
  messagesSent    Int @default(0)

  createdAt       DateTime @default(now())

  @@index([date])
}
```

## UserBlock

```prisma
model UserBlock {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  blockerId       String   @db.ObjectId
  blockedUserId   String   @db.ObjectId
  reason          String?
  blockedAt       DateTime @default(now())



  blocker         User     @relation("UserBlocker", fields: [blockerId], references: [id], onDelete: Cascade)
  blockedUser     User     @relation("UserBlocked", fields: [blockedUserId], references: [id], onDelete: Cascade)

  @@index([blockerId])
  @@index([blockedUserId])
  @@unique([blockerId, blockedUserId])
}
```

## UserFlag

```prisma
model UserFlag {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  userId          String   @db.ObjectId
  flagType        String   // "spam", "profanity", "suspicious", "multiple_reports"
  reason          String
  severity        String   @default("medium") // "low", "medium", "high", "critical"
  autoGenerated   Boolean  @default(false)

  dismissed       Boolean  @default(false)
  dismissReason   String?
  dismissedBy     String?  @db.ObjectId
  dismissedAt     DateTime?

  createdAt       DateTime @default(now())



  user            User     @relation("UserFlagged", fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([flagType])
  @@index([severity])
  @@index([createdAt])
}
```

## UserViolation

```prisma
model UserViolation {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  userId          String   @db.ObjectId
  violationType   String   // "warning", "suspension", "ban"
  reason          String
  severity        String   @default("medium") // "low", "medium", "high", "critical"
  status          String   @default("active") // "active", "expired", "revoked"

  duration        Int?
  expiresAt       DateTime?



  user            User     @relation("UserViolated", fields: [userId], references: [id], onDelete: Cascade)
  adminId         String   @db.ObjectId
  admin           User     @relation("ViolationAdmin", fields: [adminId], references: [id], onDelete: Cascade)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([userId])
  @@index([violationType])
  @@index([status])
  @@index([createdAt])
}
```

## AbuseReport

```prisma
model AbuseReport {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  reporterId      String   @db.ObjectId
  reportedUserId  String   @db.ObjectId
  messageId       String?  @db.ObjectId
  conversationId  String?  @db.ObjectId
  reason          String   // "spam", "harassment", "inappropriate", "scam", "other"
  description     String
  status          String   @default("pending") // "pending", "reviewed", "resolved", "dismissed"

  adminNotes      String?
  handledBy       String?  @db.ObjectId
  handledAt       DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt



  reporter        User     @relation("AbuseReporter", fields: [reporterId], references: [id], onDelete: Cascade)
  reportedUser    User     @relation("AbuseReported", fields: [reportedUserId], references: [id], onDelete: Cascade)
  message         SupportMessage? @relation("AbuseReportMessage", fields: [messageId], references: [id], onDelete: Cascade)


  @@index([reporterId])
  @@index([reportedUserId])
  @@index([status])
  @@index([reason])
  @@index([createdAt])
}
```

## ChatAuditLog

```prisma
model ChatAuditLog {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  userId          String   @db.ObjectId
  action          String   // "message_sent", "message_received", "user_blocked", etc.
  conversationId  String?  @db.ObjectId
  messageId       String?  @db.ObjectId
  targetUserId    String?  @db.ObjectId
  details         Json?

  ipAddress       String?
  userAgent       String?
  severity        String   @default("low") // "low", "medium", "high", "critical"
  hash            String   // For integrity verification

  timestamp       DateTime @default(now())



  user            User     @relation("AuditLogUser", fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([action])
  @@index([severity])
  @@index([timestamp])
}
```

## AuditLog

```prisma
model AuditLog {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  userId          String   @db.ObjectId
  action          String
  resourceType    String
  resourceId      String
  details         Json?

  ipAddress       String?
  userAgent       String?
  severity        String   @default("low") // "low", "medium", "high", "critical"
  hash            String   // For integrity verification

  timestamp       DateTime @default(now())



  user            User     @relation("GeneralAuditLogUser", fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([action])
  @@index([resourceType])
  @@index([severity])
  @@index([timestamp])
}
```

## PlatformAnalytics

```prisma
model PlatformAnalytics {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId

  date            DateTime @default(now())

  totalMessages   Int @default(0)
  activeConversations Int @default(0)
  avgResponseTime Int @default(0) // in minutes
  responseRate    Float @default(0) // percentage
  conversionRate  Float @default(0) // percentage
  customerSatisfaction Float @default(0)

  peakUsageTimes  Int[] // Array of peak hours
  messageVolumeTrend Json // Daily message volume data

  responseTimeByRole Json // {role: timeInMinutes}

  supportTicketMetrics Json

  userEngagement  Json

  conversionMetrics Json

  qualityMetrics  Json

  createdAt       DateTime @default(now())

  @@index([date])
}
```

## PerformanceScore

```prisma
model PerformanceScore {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId

  providerId      String   @db.ObjectId
  provider        User     @relation("PerformanceScoreProvider", fields: [providerId], references: [id], onDelete: Cascade)

  overallScore    Int @default(0)

  responseTimeScore Int @default(0)
  responseRateScore Int @default(0)
  customerSatisfactionScore Int @default(0)
  conversionRateScore Int @default(0)
  messageQualityScore Int @default(0)

  totalBookings   Int @default(0)
  totalRevenue    Float @default(0)
  customerRating  Float @default(0)

  rank            Int @default(0)
  percentile      Float @default(0)

  previousScore   Int?
  scoreChange     Int @default(0) // positive = improvement

  category        String @default("FAIR") // EXCELLENT, GOOD, FAIR, POOR

  periodStart     DateTime
  periodEnd       DateTime

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([providerId])
  @@index([overallScore])
  @@index([rank])
  @@index([category])
  @@index([periodStart, periodEnd])
}
```

## RealTimeActivity

```prisma
model RealTimeActivity {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId

  timestamp       DateTime @default(now())

  activeConversations Int @default(0)
  onlineUsers     Int @default(0)
  messagesInLast5Min Int @default(0)

  websocketConnections Int @default(0)
  messageQueueSize Int @default(0)
  systemLoad      Float @default(0)

  awaitingResponse Int @default(0)
  recentEscalations Int @default(0)

  recentMessages  Json // Array of recent message data
  activeUsers     Json // Array of active user data

  createdAt       DateTime @default(now())

  @@index([timestamp])
}
```

## Conversation

```prisma
model Conversation {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  participants    String[] @db.ObjectId // Array of user IDs in conversation
  participantRoles String[] // Array of roles corresponding to participants

  type            ConversationType
  title           String? // Optional conversation title
  description     String? // Optional conversation description

  relatedBookingId String? @db.ObjectId
  relatedBookingType String? // "property", "vehicle", "tour"
  relatedServiceId String? @db.ObjectId
  relatedServiceType String? // "property", "vehicle", "tour"

  isActive        Boolean @default(true)
  isArchived      Boolean @default(false)
  isPinned        Boolean @default(false)

  hiddenBy        String[] @db.ObjectId

  lastMessageId   String? @db.ObjectId
  lastMessageAt   DateTime @default(now())
  messageCount    Int @default(0)

  unreadCount     Json // {userId: count} for each participant
  lastReadAt      Json // {userId: timestamp} for each participant

  responseTime    Int? // Average response time in minutes
  customerSatisfaction Float?
  qualityScore    Float?

  messages        Message[] @relation("ConversationMessages")

  notifications   ChatNotification[]

  propertyBookings PropertyBooking[] @relation("PropertyBookingConversation")
  vehicleBookings VehicleBooking[] @relation("VehicleBookingConversation")
  tourBookings TourBooking[] @relation("TourBookingConversation")

  @@index([participants])
  @@index([type])
  @@index([isActive])
  @@index([lastMessageAt])
  @@index([relatedBookingId])
  @@index([relatedServiceId])
  @@index([participants, lastMessageAt])
  @@index([participants, isActive])
  @@index([hiddenBy])
}
```

## Message

```prisma
model Message {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  content         String
  type            MessageType @default(TEXT)

  senderId        String   @db.ObjectId
  sender          User     @relation("MessageSender", fields: [senderId], references: [id], onDelete: Cascade)
  senderRole      UserRole

  conversationId  String   @db.ObjectId
  conversation    Conversation @relation("ConversationMessages", fields: [conversationId], references: [id], onDelete: Cascade)

  replyToId       String? @db.ObjectId
  replyTo         Message? @relation("MessageReply", fields: [replyToId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  replies         Message[] @relation("MessageReply")

  attachments     Json[] // Array of {url, name, type, size}

  isRead          Boolean @default(false)
  readBy          String[] @db.ObjectId // Array of user IDs who read it
  readAt          Json // {userId: timestamp}

  isEdited        Boolean @default(false)
  editedAt        DateTime?
  editHistory     Json[] // Array of {content, editedAt}

  isDeleted       Boolean @default(false)
  deletedAt       DateTime?
  deletedBy       String? @db.ObjectId

  sentimentScore  Float?
  professionalTone Float?
  qualityScore    Float?
  language        String?

  systemData      Json?

  notifications   ChatNotification[]

  @@index([conversationId])
  @@index([senderId])
  @@index([createdAt])
  @@index([isRead])
  @@index([conversationId, createdAt])
  @@index([senderId, createdAt])
  @@index([type])
  @@index([isDeleted])
}
```

## ChatNotification

```prisma
model ChatNotification {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())

  userId          String   @db.ObjectId
  user            User     @relation("ChatNotificationUser", fields: [userId], references: [id], onDelete: Cascade)

  conversationId  String   @db.ObjectId
  conversation    Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)

  messageId       String   @db.ObjectId
  message         Message  @relation(fields: [messageId], references: [id], onDelete: Cascade)

  title           String
  body            String
  type            String @default("message") // "message", "mention", "system"

  isRead          Boolean @default(false)
  readAt          DateTime?

  isDelivered     Boolean @default(false)
  deliveredAt     DateTime?

  priority        String @default("normal") // "low", "normal", "high", "urgent"
  category        String? // "booking", "support", "general"

  @@index([userId])
  @@index([isRead])
  @@index([conversationId])
  @@index([createdAt])
  @@index([userId, isRead])
  @@index([userId, createdAt])
}
```

## ChatAnalytics

```prisma
model ChatAnalytics {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId

  date            DateTime @default(now())
  period          String @default("daily") // "hourly", "daily", "weekly", "monthly"

  totalConversations Int @default(0)
  activeConversations Int @default(0)
  newConversations Int @default(0)
  closedConversations Int @default(0)

  totalMessages   Int @default(0)
  messagesSent    Int @default(0)
  messagesReceived Int @default(0)
  averageMessagesPerConversation Float @default(0)

  averageResponseTime Int @default(0) // in minutes
  firstResponseTime Int @default(0) // in minutes
  responseRate    Float @default(0) // percentage

  activeUsers     Int @default(0)
  newUsers        Int @default(0)
  returningUsers  Int @default(0)

  averageQualityScore Float @default(0)
  flaggedMessages Int @default(0)
  deletedMessages Int @default(0)

  platformId      String? @db.ObjectId
  serviceType     String? // "property", "vehicle", "tour"

  createdAt       DateTime @default(now())

  @@index([date])
  @@index([period])
  @@index([platformId])
  @@index([serviceType])
  @@index([date, period])
}
```

## ChatInsight

```prisma
model ChatInsight {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  createdAt       DateTime @default(now())

  type            String // "improvement", "achievement", "trend", "recommendation", "warning"
  priority        String // "low", "medium", "high", "critical"
  category        String // "response_time", "conversion", "quality", "engagement"

  targetType      String // "provider", "customer", "admin", "platform"
  targetId        String? @db.ObjectId

  title           String
  description     String
  action          String
  impact          String

  data            Json?
  metrics         Json?

  isRead          Boolean @default(false)
  isActioned      Boolean @default(false)
  actionedAt      DateTime?
  actionedBy      String? @db.ObjectId

  expiresAt       DateTime?
  isExpired       Boolean @default(false)

  @@index([targetType])
  @@index([targetId])
  @@index([type])
  @@index([priority])
  @@index([isRead])
  @@index([createdAt])
  @@index([expiresAt])
}
```

## ErrorLog

```prisma
model ErrorLog {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  message         String
  details         String?
  errorCode       String?
  stackTrace      String?
  severity        String   // "CRITICAL", "WARNING", "INFO"
  type            String   // "database", "payment", "email", "api", "system"
  status          String   @default("OPEN") // "OPEN", "ASSIGNED", "RESOLVED"

  userId          String?  @db.ObjectId
  user            User?    @relation("ErrorLogUser", fields: [userId], references: [id], onDelete: Cascade)

  page            String?
  browser         String?
  ipAddress       String?
  userAgent       String?

  resolution      String?
  resolvedAt      DateTime?
  resolvedBy      String?  @db.ObjectId
  assignedTo      String?  @db.ObjectId

  reopenedAt      DateTime?
  reopenedBy      String?  @db.ObjectId
  reopenReason    String?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([severity])
  @@index([type])
  @@index([status])
  @@index([userId])
  @@index([createdAt])
}
```

## ActivityLog

```prisma
model ActivityLog {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  type            String   // "USER_LOGIN", "USER_REGISTRATION", "BOOKING_CREATED", etc.
  description     String
  userId          String?  @db.ObjectId
  user            User?    @relation("ActivityLogUser", fields: [userId], references: [id], onDelete: Cascade)

  ipAddress       String?
  userAgent       String?
  location        String?
  metadata        Json?

  createdAt       DateTime @default(now())

  @@index([type])
  @@index([userId])
  @@index([createdAt])
}
```

## PlatformSetting

```prisma
model PlatformSetting {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  key             String   @unique
  value           String
  description     String?
  category        String   // "general", "payment", "email", "security"
  isPublic        Boolean  @default(false)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([category])
  @@index([isPublic])
}
```

## EmailTemplate

```prisma
model EmailTemplate {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  name            String
  subject         String
  fromName        String
  fromEmail       String
  body            String
  category        String   // "customer", "provider", "admin"
  description     String?
  isEnabled       Boolean  @default(true)

  createdById     String   @db.ObjectId
  createdBy       User     @relation("EmailTemplateCreator", fields: [createdById], references: [id], onDelete: Cascade)

  usageCount      Int @default(0)
  lastUsedAt      DateTime?

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([category])
  @@index([isEnabled])
  @@index([createdById])
}
```

## NotificationSetting

```prisma
model NotificationSetting {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  type            String   // "admin", "user", "push", "sms"
  settings        Json     // Configuration settings
  isEnabled       Boolean  @default(true)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([type])
  @@index([isEnabled])
}
```

## SecuritySetting

```prisma
model SecuritySetting {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  category        String   // "authentication", "rate_limiting", "encryption", "backup"
  settings        Json     // Configuration settings
  isEnabled       Boolean  @default(true)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([category])
  @@index([isEnabled])
}
```

## Job

```prisma
model Job {
  id              String   @id @default(auto()) @map("_id") @db.ObjectId
  title           String
  department      String   // "Engineering", "Design", "Operations", "Marketing", etc.
  location        String   // "Remote", "Skardu, Pakistan", "Remote / Skardu, Pakistan"
  type            String   // "Full-time", "Part-time", "Contract", "Internship"
  description     String
  requirements    String[] // Array of requirement strings
  responsibilities String[] // Array of responsibility strings
  benefits        String[] // Array of benefit strings
  salaryRange     String?  // e.g., "PKR 100,000 - PKR 200,000"
  applicationEmail String  @default("careers@findotrip.com")
  applicationUrl  String?  // Optional external application URL

  isActive        Boolean  @default(true)
  isPublished     Boolean  @default(true)

  viewCount       Int      @default(0)
  applicationCount Int     @default(0)

  createdById     String   @db.ObjectId
  createdBy       User     @relation("JobCreator", fields: [createdById], references: [id], onDelete: Cascade)

  postedAt        DateTime @default(now())
  expiresAt       DateTime?
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([isActive])
  @@index([isPublished])
  @@index([department])
  @@index([type])
  @@index([createdById])
  @@index([postedAt])
  @@index([expiresAt])
}
```
