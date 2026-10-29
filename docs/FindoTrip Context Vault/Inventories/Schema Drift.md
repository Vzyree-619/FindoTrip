---
tags: [findotrip, inventory]
status: static-analysis
---

# Candidate schema drift

Database delegates found in application text but absent from the active schema. These are migration triage candidates, not compile diagnostics: aliases, raw MongoDB collections, generated clients, and inactive route files require interpretation. Block comments and whole-line comments were removed.

## `accommodation`

- `app/routes/api/booking.create.tsx`
- `app/routes/book.stay.id.tsx`
- `app/routes/booking.guest-details.tsx`
- `app/routes/sitemap[.]xml.tsx`
- `app/routes/stays.id.tsx`

## `adminNotificationRecipient`

- `app/routes/admin.settings.notifications.tsx`

## `automationExecution`

- `app/routes/admin.support.automation.tsx`

## `automationRule`

- `app/routes/admin.support.automation.tsx`

## `backupInfo`

- `app/lib/admin.server.ts`
- `app/routes/admin.settings.security.tsx`

## `blockedIP`

- `app/lib/admin.server.ts`
- `app/routes/admin.settings.security.tsx`

## `booking`

- `app/lib/admin.server.ts`
- `app/routes/admin.analytics.activity.tsx`
- `app/routes/admin.analytics.growth.tsx`
- `app/routes/api/booking.cancel.tsx`
- `app/routes/api/booking.confirm.tsx`
- `app/routes/api/booking.create.tsx`
- `app/routes/booking.guest-details.tsx`

## `cannedResponse`

- `app/routes/admin.support.canned-responses.tsx`

## `car`

- `app/routes/sitemap[.]xml.tsx`

## `emailLog`

- `app/routes/admin.settings.emails.tsx`

## `failedLoginAttempt`

- `app/routes/admin.settings.security.tsx`

## `marketingSpend`

- `app/routes/admin.analytics.growth.tsx`

## `notificationLog`

- `app/lib/admin.server.ts`
- `app/routes/admin.settings.notifications.tsx`

## `notificationSettings`

- `app/routes/admin.settings.notifications.tsx`

## `pushNotificationSettings`

- `app/routes/admin.settings.notifications.tsx`

## `reviewRequest`

- `app/lib/ratings.server.ts`
- `app/lib/review-requests.server.ts`
- `app/routes/booking.$id.review.tsx`

## `securitySettings`

- `app/routes/admin.settings.security.tsx`

## `serviceRequest`

- `app/routes/api/upload-document.tsx`
- `app/routes/register.property-owner.tsx`
- `app/routes/register.tour-guide.tsx`

## `session`

- `app/routes/admin.analytics.activity.tsx`

## `smsSettings`

- `app/routes/admin.settings.notifications.tsx`

## `supportAttachment`

- `app/routes/admin.support.attachments.tsx`
