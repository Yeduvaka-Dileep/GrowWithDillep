# Feature: account

The learner's own area: dashboard, profile (everything asked at sign-up), goals, security, orders and receipts,
wishlist, and refer-a-friend.

> **Status:** connected to the API. Profile writes go through auth thunks (`updateProfile`,
> `uploadAvatar`, `changePassword`); orders come from checkout; the wishlist from cart.

## Core business logic

- **Sign-up is two steps.** Step 1 (auth `/register`): name, email, mobile (normalised to `+91 XXXXX XXXXX`),
  password. Step 2 (`/welcome`): goals (category chips, required), learner type, qualification, state, city, target
  exam. Visitors' homepage goal choice pre-fills step 2. Goals drive personalisation everywhere (homepage, course
  sort "Recommended", exam calendar, notifications).
- **Profile** (`/account/profile?tab=details|goals|security`): edit name, phone, email (**changing the email needs
  the current password** and an unused address), avatar (JPG/PNG/WebP ≤ 2 MB), goals and details, password
  (strong, different from the current one), signed-in devices.
- **Dashboard** (`/account`): profile completeness prompt, two counts (active courses, ending this week), active courses with days left and renew links, picked
  courses for the goal.
- **Orders** (`/account/orders?status=`): every payment, failed and refunded included; receipt page
  `/account/orders/:id` is printable and shows "Paid together" for cart payments.
- **Wishlist** (`/account/wishlist`): hearts from course cards; offers on wishlist courses appear in the bell.
- **Refer a friend** (`/account/refer`, `hooks/useReferrals.ts`): each learner has a stable code from the server
  (e.g. `PRIYA7K2Q`) and link `/register?ref=CODE`; sign-up with it stores `referredBy`. The page lists friends (first
  name + initial only) as _joined_, _bought_ or _claimed_. When a friend has a paid order the inviter claims
  the reward the server reports (`rewardPaise`, `rewardDays`; `useClaimReferral`): a one-time personal coupon (60 days, shown at checkout). One reward per
  friend; strangers and repeat claims are refused. A claimed reward shows its
  code with a **copy** button ("Copied to clipboard" toast, `lib/clipboard.ts`).

## Public API (`index.ts`)

`accountRoutes`, `ACCOUNT_NAV`.

## Routes (behind `RequireAuth`)

| Path                                          | Page                             |
| --------------------------------------------- | -------------------------------- |
| `/welcome`                                    | `WelcomePage` (sign-up step 2)   |
| `/account`                                    | `AccountDashboardPage`           |
| `/account/profile`                            | `ProfilePage`                    |
| `/account/orders`, `/account/orders/:orderId` | `OrdersPage`, `OrderReceiptPage` |
| `/account/wishlist`                           | `WishlistPage`                   |
| `/account/refer`                              | `ReferPage`                      |

## Data and API

`PATCH /me`, `POST /me/password`, `POST /me/avatar`, `GET/DELETE /me/sessions` (`hooks/useDevices.ts`),
`GET /me/referrals` and `POST /me/referrals/:friendId/claim` (`hooks/useReferrals.ts`; the server re-checks the
friend's paid order). Devices and referrals use TanStack Query directly; orders and the wishlist come from the
bootstrap data. Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Dependencies

`auth`, `checkout` (orders, coupons), `cart` (wishlist), `catalog`, `library`.

## Tests

`utils.test.ts` (goals ⇄ profile, order totals, completeness, avatar checks), `referrals.test.ts` (against the test API:
stable codes, claim once after the friend bought, strangers refused), `app/router/accountRoutes.test.tsx`.
