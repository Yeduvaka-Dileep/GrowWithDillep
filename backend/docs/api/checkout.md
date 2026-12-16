# checkout: paying, offers, orders and refunds

Code: `app/modules/checkout/`, gateway in `app/core/payments.py`, offer rules in `app/services/coupons.py`.

## Paying (signed in)

```
POST /checkout/orders   → payment created (amount fixed by the server)
  (Razorpay Checkout opens in the browser with gatewayOrderId)
POST /checkout/verify   → signature checked → orders paid + access granted
POST /checkout/webhooks/razorpay  → same result if the browser closed (idempotent)
```

| Method | Path                            | Body / returns                                                                     |
| ------ | ------------------------------- | ---------------------------------------------------------------------------------- |
| GET    | `/checkout/offers`              | `Coupon[]` the user may use (listed at checkout, or made for them)                 |
| POST   | `/checkout/coupons/validate`    | `{ code, priceIds }` → `{ ok, coupon, discountPaise, perLine, totalPaise }` or 422 with the reason |
| POST   | `/checkout/orders`              | `{ priceIds: [..1–10], couponCode? }` → 201 `{ paymentId, provider, amountPaise, currency, gatewayOrderId, keyId }` |
| POST   | `/checkout/verify`              | `{ paymentId, gatewayPaymentId?, signature?, failed?, simulateFailure? }` → `{ orders }`, or 402 "The payment was declined. No money was taken — please try again." |
| GET    | `/checkout/orders/:id`          | `{ order, group }` (own orders; staff with `orders.view`)                          |
| POST   | `/checkout/webhooks/razorpay`   | Razorpay events (`X-Razorpay-Signature` checked)                                   |

`PAYMENT_PROVIDER=mock` (tests): no money moves; `simulateFailure: true` declines. `razorpay`: real orders
(`payment_capture: 1`) and HMAC-SHA256 signature checks with the key secret (checkout) and the webhook secret
(webhook). Webhooks are refused while `RAZORPAY_WEBHOOK_SECRET` is empty. A total of ₹0 (100 % offer) gets
`provider: "free"`: no payment window, `/checkout/verify` completes it. Razorpay's smallest payment is ₹1.
If Razorpay is unreachable or the keys are missing: `503 payments_unavailable`; if it refuses: `502
gateway_error` with Razorpay's description. A payment marked failed (window closed) that Razorpay later reports
as captured (webhook) replaces its failed orders with paid ones.

## Rules

- **The price comes from the catalogue, the discount from the code**: nothing the page sends changes the amount.
- One plan per course per payment; plans no longer on sale are refused; a fixed-date plan that would add no days
  is refused ("…this plan would not extend your access.").
- **Access only after verification.** A declined payment records `failed` orders and grants nothing.
- A cart payment makes **one order per plan** sharing `groupId` and the payment reference; each course gets
  its own access period (renewal rule in [library](library.md)).
- **Offers:** code 3–20 letters/digits, case-insensitive. Checks in order: switched off / for other users →
  "This code is not valid." (not discoverable) · not started · ended · already used by you · fully used · not
  for this plan. Percent codes apply to every eligible line of a cart; flat codes once, to the most expensive
  eligible line. A code counts as used only after a successful payment.

## Admin

| Method | Path                           | Permission       | Body / returns                                          |
| ------ | ------------------------------ | ---------------- | ------------------------------------------------------- |
| GET    | `/admin/orders`                | `orders.view`    | `Order[]`                                               |
| POST   | `/admin/orders/:id/refund`     | `orders.refund`  | `{ reason (≥ 5), keepAccess? }` → `{ order, removedAccess }` |
| GET    | `/admin/offers`                | `products.write` / `access.grant` / `users.view` | `Coupon[]` with `redeemedBy` |
| POST   | `/admin/offers`                | `products.write` | `CouponDraft` → 201 `Coupon`                            |
| PUT    | `/admin/offers/:id`            | `products.write` | `CouponDraft` → `Coupon`                                |
| DELETE | `/admin/offers/:id`            | `products.write` | `{ ok }`                                                |

**Refunds:** full amount, paid orders only, never twice. Unless `keepAccess` (goodwill refund), every active
access record created by the order is revoked at once. Razorpay payments are refunded through Razorpay first
(`POST /payments/:id/refund` with this order's amount, so one order of a cart payment can be refunded alone);
if Razorpay refuses, nothing changes and the admin sees its message. `refund.gatewayRefundId` keeps Razorpay's
refund id.
**Offers:** percent 1–100 or flat ≥ ₹1; end after start; optional products, users, total uses, "show at checkout".
