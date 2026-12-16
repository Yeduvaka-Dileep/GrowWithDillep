import { formatPrice } from '@/lib/format'

import type { CartCouponCheck, Coupon, CouponCheck, Order } from './types'

/** Codes are compared without case or spaces: " welcome20 " = "WELCOME20". */
export function normalizeCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase()
}

export function describeDiscount(coupon: Pick<Coupon, 'discountType' | 'value'>): string {
  return coupon.discountType === 'percent'
    ? `${coupon.value}% off`
    : `${formatPrice(coupon.value)} off`
}

export function discountFor(coupon: Coupon, amountPaise: number): number {
  const raw =
    coupon.discountType === 'percent'
      ? Math.round((amountPaise * coupon.value) / 100)
      : coupon.value
  return Math.min(Math.max(raw, 0), amountPaise)
}

/** A generic message for codes a user may not see, so targeted offers are not discoverable. */
export const INVALID_CODE = 'This code is not valid.'

/**
 * Whether a coupon can be used for this purchase, and the discount. Mirrors the server check made
 * when the order is created; the browser never decides the final amount.
 */
export function evaluateCoupon(params: {
  coupon: Coupon | undefined
  userId: string
  productId: string
  amountPaise: number
  now: number
}): CouponCheck {
  const { coupon, userId, productId, amountPaise, now } = params
  if (!coupon || !coupon.isActive) return { ok: false, reason: INVALID_CODE }
  if (coupon.userIds.length > 0 && !coupon.userIds.includes(userId)) {
    return { ok: false, reason: INVALID_CODE }
  }
  if (coupon.startsAt && now < Date.parse(coupon.startsAt)) {
    return { ok: false, reason: 'This offer has not started yet.' }
  }
  if (coupon.endsAt && now >= Date.parse(coupon.endsAt)) {
    return { ok: false, reason: 'This offer has ended.' }
  }
  if (coupon.redeemedBy.includes(userId)) {
    return { ok: false, reason: 'You have already used this code.' }
  }
  if (coupon.maxRedemptions !== null && coupon.redeemedBy.length >= coupon.maxRedemptions) {
    return { ok: false, reason: 'This offer has been fully used.' }
  }
  if (coupon.productIds.length > 0 && !coupon.productIds.includes(productId)) {
    return { ok: false, reason: 'This code does not apply to this plan.' }
  }
  const discountPaise = discountFor(coupon, amountPaise)
  return { ok: true, coupon, discountPaise, totalPaise: amountPaise - discountPaise }
}

export function findCoupon(coupons: readonly Coupon[], code: string): Coupon | undefined {
  const wanted = normalizeCode(code)
  return coupons.find((c) => c.code === wanted)
}

/** Offers to list at checkout: shown, usable by this user for this product right now. */
export function availableOffers(
  coupons: readonly Coupon[],
  params: { userId: string; productId: string; amountPaise: number; now: number },
): CouponCheck[] {
  return coupons
    .filter((coupon) => coupon.showAtCheckout)
    .map((coupon) => evaluateCoupon({ coupon, ...params }))
    .filter((check) => check.ok)
    .sort((a, b) => (a.ok && b.ok ? b.discountPaise - a.discountPaise : 0))
}

/**
 * A coupon on a cart of several plans. Each line is checked with the same rules as a single
 * purchase. A **percent** offer applies to every line it is valid for; a **flat** offer applies once,
 * to the most expensive line it is valid for. The code counts as used once.
 */
export function evaluateCartCoupon(params: {
  coupon: Coupon | undefined
  userId: string
  lines: readonly { productId: string; amountPaise: number }[]
  now: number
}): CartCouponCheck {
  const { coupon, userId, lines, now } = params
  const checks = lines.map((line) => evaluateCoupon({ coupon, userId, now, ...line }))
  const firstOk = checks.find((check) => check.ok)
  if (!coupon || !firstOk) {
    const failed = checks.find((check) => !check.ok)
    const reason = failed && !failed.ok ? failed.reason : INVALID_CODE
    return {
      ok: false,
      reason:
        reason === 'This code does not apply to this plan.'
          ? 'This code does not apply to the plans in your cart.'
          : reason,
    }
  }
  let perLine = checks.map((check) => (check.ok ? check.discountPaise : 0))
  if (coupon.discountType === 'flat') {
    let best = -1
    checks.forEach((check, index) => {
      const amount = lines[index]?.amountPaise ?? 0
      if (check.ok && (best === -1 || amount > (lines[best]?.amountPaise ?? 0))) best = index
    })
    perLine = perLine.map((discount, index) => (index === best ? discount : 0))
  }
  return {
    ok: true,
    coupon,
    perLine,
    discountPaise: perLine.reduce((sum, d) => sum + d, 0),
  }
}

/** Offers to list on the cart page, biggest saving first. */
export function availableCartOffers(
  coupons: readonly Coupon[],
  params: {
    userId: string
    lines: readonly { productId: string; amountPaise: number }[]
    now: number
  },
): Extract<CartCouponCheck, { ok: true }>[] {
  return coupons
    .filter((coupon) => coupon.showAtCheckout)
    .map((coupon) => evaluateCartCoupon({ coupon, ...params }))
    .filter((check): check is Extract<CartCouponCheck, { ok: true }> => check.ok)
    .sort((a, b) => b.discountPaise - a.discountPaise)
}

/** Lifecycle shown to the admin. */
export type CouponState = 'active' | 'scheduled' | 'ended' | 'used_up' | 'off'

export function couponState(coupon: Coupon, now: number): CouponState {
  if (!coupon.isActive) return 'off'
  if (coupon.endsAt && now >= Date.parse(coupon.endsAt)) return 'ended'
  if (coupon.maxRedemptions !== null && coupon.redeemedBy.length >= coupon.maxRedemptions) {
    return 'used_up'
  }
  if (coupon.startsAt && now < Date.parse(coupon.startsAt)) return 'scheduled'
  return 'active'
}

/** The orders paid together with `order` in one cart payment (itself included), oldest first. */
export function orderGroup(orders: readonly Order[], order: Order): Order[] {
  if (!order.groupId) return [order]
  return orders.filter((o) => o.groupId === order.groupId && o.userId === order.userId)
}
