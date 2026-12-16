# Feature: notifications

The **bell** in the header (signed-in learners): everything that needs the learner's attention, plus messages the
admin sends. There is no separate notifications page; the bell lists everything.

> **Status:** connected to the API. Admin messages and the learner's read/cleared ids come from
> `/bootstrap` (`me.notifications`); other alerts (expiring access, exams, offers, cart) are still computed
> in the browser (`useNotificationInput` → `buildNotifications`). Read and clear are saved with
> `POST /me/notifications/read|clear`.

## Core business logic

`buildNotifications(input, now)` (pure, tested) produces, newest first:

| Kind            | When                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------- |
| Access ending   | An active course ends within **7 days** (the last end date, so a scheduled renewal silences it) |
| Exam (reminded) | Applications open within 3 days · last date within 7 days · exam within 14 days                 |
| Wishlist offer  | A wishlist course's lowest plan is discounted                                                   |
| Personal offer  | An active personal coupon not used yet (cart offers, referral rewards)                          |
| Cart            | Something has waited in the cart for 24 hours                                                   |
| Admin message   | A broadcast whose segment reaches the learner                                                   |

- **Ids encode the situation** (e.g. the expiry date or the cart size), so a changed situation shows as a new,
  unread alert; reading is stored per user (`markedRead`).
- **Segments** (`broadcastReaches`): everyone / customers / non-customers, optionally only some goals; or named
  people (`userIds`, used by cart offers).
- Bell: unread badge (max 9+), every notification (scrolls), **Mark all as read** and **Clear all**.
- **Clear all** hides the current notifications for that learner (`cleared` per user, later
  `POST /me/notifications/clear`). Because ids encode the situation, a new situation (another reminder, a new
  message) appears again.

Job alerts were removed from the platform (the exam calendar covers them), so there are no job notifications. The
seed broadcast announces Prompt studio and links to `/prompts`.

## Public API (`index.ts`)

`NotificationBell`, `useNotifications` (`items`, `markRead`, `markAllRead`, `clearAll`), `broadcastReaches`, `buildNotifications`; for the
admin `broadcastSent`, `broadcastDeleted`, `selectBroadcasts`; types.

## Routes

None (`/notifications` was removed; it is a 404).

## Dependencies

`auth`, `library`, `careers`, `cart`, `catalog`, `checkout` (coupons). Only the cms header and admin use it.

## Tests

`utils.test.ts` (each alert window, situation ids, sort order, segments), `app/router/engagementRoutes.test.tsx`
(bell count and list, mark all read, clear all, no page), `admin/engagement.test.ts` (a cart offer reaches only that learner).
