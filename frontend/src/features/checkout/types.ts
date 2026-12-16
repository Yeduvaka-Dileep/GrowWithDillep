/** Client-side progress of one payment attempt. */
export type CheckoutStatus =
  'idle' | 'creating_order' | 'awaiting_payment' | 'verifying' | 'succeeded' | 'failed'

export type OrderStatus = 'paid' | 'failed' | 'refunded'

/** A full refund made by the admin (finance). Access bought with the order ends at once. */
export type OrderRefund = {
  at: string
  /** Staff member who made it. */
  byName: string
  reason: string
  amountPaise: number
}

/** An order as `/me/orders` would return it. Amounts in paise. */
export type Order = {
  id: string
  userId: string
  productId: string
  productName: string
  priceId: string
  planLabel: string
  /** What was charged, after the coupon discount. */
  amountPaise: number
  /** Coupon applied to this order, if any. */
  couponCode: string | null
  discountPaise: number
  status: OrderStatus
  createdAt: string
  /** Gateway payment reference (Razorpay `pay_…`); null when the payment failed. */
  paymentRef: string | null
  /** End of access after this order (renewals included); null when the payment failed. */
  accessUntil: string | null
  /** Set when the order was refunded (`status: 'refunded'`). */
  refund: OrderRefund | null
  /**
   * Orders paid together in one cart payment share this id (and the payment reference). Each
   * course stays its own order, so receipts, revenue and refunds work per course.
   */
  groupId?: string | null
}

export type PayInput = {
  priceId: string
  /** Offer code typed or picked by the user; the discount is recalculated "server-side". */
  couponCode?: string | null
  /** Test mode (`mock` provider) only: the server declines the payment. */
  simulateFailure?: boolean
}

export type PayCartInput = {
  /** The plans in the cart (one per product). Amounts are looked up "server-side". */
  priceIds: string[]
  couponCode?: string | null
  /** Test mode (`mock` provider) only: the server declines the payment. */
  simulateFailure?: boolean
}

export type DiscountType = 'percent' | 'flat'

/** An offer created by the admin, used through a code at checkout. Amounts in paise. */
export type Coupon = {
  id: string
  /** Upper-case letters and digits, unique. */
  code: string
  description: string
  discountType: DiscountType
  /** Percent off (1–100), or the flat amount off in paise. */
  value: number
  /** Products it applies to; empty = every product. */
  productIds: string[]
  /** Users who may use it; empty = everyone ("give an offer to a user"). */
  userIds: string[]
  startsAt: string | null
  endsAt: string | null
  /** Total uses allowed across all users; null = unlimited. */
  maxRedemptions: number | null
  /** Users who already used it. Each user can use a code once. */
  redeemedBy: string[]
  /** Listed under "Offers for you" at checkout for users who can use it. */
  showAtCheckout: boolean
  isActive: boolean
  createdAt: string
}

/** A coupon applied to a whole cart: the discount on each line (same order as the lines). */
export type CartCouponCheck =
  | { ok: true; coupon: Coupon; discountPaise: number; perLine: number[] }
  | { ok: false; reason: string }

export type CouponCheck =
  | { ok: true; coupon: Coupon; discountPaise: number; totalPaise: number }
  | { ok: false; reason: string }
