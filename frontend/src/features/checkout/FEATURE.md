# Feature: checkout

Turns a chosen price into a paid order and grants (or extends) access.

> **Status:** connected to the API. `pay()` (`store/payment.ts`) calls `POST /checkout/orders`, opens
> Razorpay when the server's payment provider is `razorpay`, then `POST /checkout/verify`. Access is created
> by the server; the page then reloads `/bootstrap`.

## Core business logic

### Flow (ARCHITECTURE §8.2)

```
idle → creating_order → awaiting_payment → verifying → succeeded
                                  └──────────────→ failed (payment declined; nothing granted)
```

1. **Only signed-in users** can pay. `/checkout/*` is behind `RequireAuth`; a visitor clicking "Buy now" logs in
   and returns to the same checkout URL.
2. **The price comes from the catalogue, never from the page or the URL.** The URL carries only the `priceId`. An
   unknown or inactive price shows "Plan not available".
3. **One payment at a time.** A second "Pay" while one is in progress is ignored (`condition` on the thunk), which
   prevents double charges from double-clicks.
4. **Access is granted only after the payment is verified.** On success every resource in the product gets
   `entitlementGranted` (library feature) with `source: 'purchase'` and the order id. On failure **nothing** is
   granted and a `failed` order is recorded.
5. **Renewal preview before paying.** If the user already has access to the product's resource, the summary shows
   "Current access ends X → New end date Y", using the same rule as the server: **max(now, current expiry) +
   validity** (or the fixed end date). If a fixed-date plan would not extend current access, Pay is disabled.
6. After success: a toast, then the **receipt page** `/checkout/success/:orderId` (order id, plan, amount, date,
   payment reference, access-until). It shows only the signed-in user's own orders.

### Orders and refunds

- An order is `paid`, `failed` or `refunded`. It keeps a snapshot of product, plan, amount charged (after the
  offer), offer code and discount, payment reference and access-until, so later price changes never alter it.
- **Refunds** are made by the admin (`orders.refund`, see the admin FEATURE.md): full amount, with a reason;
  the order becomes `refunded` with `refund: { at, byName, reason, amountPaise }`. Refunded orders do not count
  as revenue.

### Offers (coupon codes)

The admin creates offers (admin feature); this feature applies them. Rules: `utils.ts` `evaluateCoupon`.

- The payment card shows **Offers for you** (offers marked "show at checkout" that this user can use for this
  plan, biggest discount first) and a **coupon code** box. Applying shows the saving; the summary shows the coupon
  line and the new total; the Pay button shows the total.
- A code is refused with a clear reason: not started, ended, fully used, already used by you, not for this plan.
  Codes limited to other users, unknown or switched-off codes all get "This code is not valid."
- **The discount is recalculated when paying**, from the code only (never an amount from the page). The order
  records `couponCode` and `discountPaise`; `amountPaise` is what was charged. A successful payment marks the code
  as used by this user (each user once). A failed payment uses nothing.

### Money

Amounts are integer **paise**, shown with `formatPrice` (₹1,499 / ₹499.50). The summary shows the original price,
the discount and the **total including GST**.

### Messages

Payment errors are user-friendly ("The payment was declined. No money was taken — please try again."), never raw
gateway errors. The page shows the current step in an `aria-live` status line.

### Paying for several courses at once (`/cart`, `payForCart`)

- The cart page lists every plan with its price; visitors see "Log in to pay" (their cart is kept and merged at
  login).
- **One payment for the whole cart.** On success there is **one order per plan**, all with the same `groupId` and
  payment reference, so revenue, receipts and refunds keep working per course. Each course gets its own access
  period (renewals extend from the current end date as usual). Paid plans leave the cart.
- Refused: two plans of the same course, a plan no longer on sale, and a fixed-date plan that would add no days.
- **Coupons on a cart** (`evaluateCartCoupon`): a percent code applies to every eligible line; a flat code once, to
  the most expensive eligible line. A code for other products: "This code does not apply to the plans in your
  cart." The code is redeemed once.
- The success page shows "N courses are unlocked with one payment" and the receipts.

## Public API (`index.ts`)

`checkoutRoutes`, `cartRoutes`, `orderGroup`; for the admin feature: offers — `selectCoupons`, `couponSaved`, `couponDeleted`,
`couponState`, `describeDiscount`, `normalizeCode`; orders — `selectOrders`, `orderRefunded`. Types `Order`,
`OrderStatus`, `OrderRefund`, `Coupon`, `CouponCheck`, `DiscountType`.

## Routes

| Path                         | Page               | Access                      |
| ---------------------------- | ------------------ | --------------------------- |
| `/cart`                      | `CartPage`         | Public (paying needs login) |
| `/checkout/:priceId`         | `CheckoutPage`     | Signed in                   |
| `/checkout/success/:orderId` | `OrderSuccessPage` | Signed in; own orders only  |

## Data and API

- **Payment provider:** `/bootstrap` → `payments.provider` (`mock` or `razorpay`). With `mock` (local and tests)
  the page shows the test-mode switch **"Simulate a declined payment"**; with `razorpay` the switch is hidden and
  Razorpay Checkout opens (`store/razorpay.ts`). A declined card is shown inside Razorpay's window, where the
  buyer can try again; only closing the window ends the attempt (sent as `failed`). A declined payment (402)
  shows the "declined" message. `free` (₹0 after an offer) completes without a payment window. Local
  development uses Razorpay **test** keys (`backend/.env`): pay with Razorpay's test cards or test UPI.
- **Orders** come from `/bootstrap` (`me.orders`, or `admin.orders` for staff); `GET /checkout/orders/:id` for one.
  Refunds: `POST /admin/orders/:id/refund`.
- **Offers:** listed offers come with `/bootstrap`; a typed code is checked with `POST /checkout/coupons/validate`
  (`hooks/useCouponLookup.ts` → `couponFound`) and sent with `POST /checkout/orders`. `evaluateCoupon` gives the
  instant preview; the server decides the final price.

Data comes from the API (`backend/docs/api/`). `GET /bootstrap` fills the Redux slices at start-up and after every change (`src/api/serverData.ts`); hooks keep the TanStack Query result shape through `useServerQuery`.

## Tests

`checkoutSlice.test.ts` covers: paid order + renewal of expired access from today, early renewal adding to the
current end date, failure granting nothing, unknown price and signed-out user rejected, and double-submit ignored.
Refunds are tested in the admin feature (`store/commands/businessCommands.test.ts`). `cartCoupon.test.ts` and
`store/payForCart.test.ts` cover cart coupons and the grouped payment; `app/router/cartRoutes.test.tsx` goes from a
visitor's cart through login to paying for two courses.
`utils.test.ts` covers coupon discounts (percent, flat, never below zero), hidden targeted offers, dates, product
limits, once per user, total uses, the offer list order and the admin status. The admin feature's
`commands.test.ts` covers paying with a personal offer once.
