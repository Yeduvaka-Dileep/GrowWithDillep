import { describe, expect, it } from 'vitest'

import type { Coupon } from './types'
import { availableOffers, couponState, evaluateCoupon, findCoupon } from './utils'

const NOW = Date.parse('2026-12-08T06:00:00.000Z')

const coupon = (extra: Partial<Coupon> = {}): Coupon => ({
  id: 'cpn_1',
  code: 'SAVE20',
  description: '20% off',
  discountType: 'percent',
  value: 20,
  productIds: [],
  userIds: [],
  startsAt: null,
  endsAt: null,
  maxRedemptions: null,
  redeemedBy: [],
  showAtCheckout: true,
  isActive: true,
  createdAt: '2026-11-01T00:00:00.000Z',
  ...extra,
})

const check = (c: Coupon | undefined, extra: Partial<Parameters<typeof evaluateCoupon>[0]> = {}) =>
  evaluateCoupon({
    coupon: c,
    userId: 'u1',
    productId: 'p1',
    amountPaise: 99_900,
    now: NOW,
    ...extra,
  })

describe('evaluateCoupon', () => {
  it('calculates percent and flat discounts, never below zero', () => {
    expect(check(coupon())).toMatchObject({ ok: true, discountPaise: 19_980, totalPaise: 79_920 })
    expect(check(coupon({ discountType: 'flat', value: 50_000 }))).toMatchObject({
      ok: true,
      totalPaise: 49_900,
    })
    expect(check(coupon({ discountType: 'flat', value: 200_000 }))).toMatchObject({
      ok: true,
      totalPaise: 0,
    })
  })

  it('hides targeted offers from other users with a generic message', () => {
    expect(check(coupon({ userIds: ['u2'] }))).toEqual({
      ok: false,
      reason: 'This code is not valid.',
    })
    expect(check(coupon({ userIds: ['u1'] }))).toMatchObject({ ok: true })
    expect(check(undefined)).toEqual({ ok: false, reason: 'This code is not valid.' })
    expect(check(coupon({ isActive: false }))).toMatchObject({ ok: false })
  })

  it('checks dates, products, per-user and total limits', () => {
    expect(check(coupon({ startsAt: '2026-12-09T00:00:00.000Z' }))).toMatchObject({
      reason: /not started/,
    })
    expect(check(coupon({ endsAt: '2026-12-08T06:00:00.000Z' }))).toMatchObject({ reason: /ended/ })
    expect(check(coupon({ productIds: ['p2'] }))).toMatchObject({ reason: /does not apply/ })
    expect(check(coupon({ redeemedBy: ['u1'] }))).toMatchObject({ reason: /already used/ })
    expect(check(coupon({ redeemedBy: ['u2'], maxRedemptions: 1 }))).toMatchObject({
      reason: /fully used/,
    })
  })
})

describe('offers at checkout', () => {
  it('finds codes ignoring case and spaces', () => {
    expect(findCoupon([coupon()], ' save20 ')?.id).toBe('cpn_1')
  })

  it('lists only shown, usable offers, biggest discount first', () => {
    const offers = availableOffers(
      [
        coupon({ id: 'small', value: 10 }),
        coupon({ id: 'big', value: 30 }),
        coupon({ id: 'hidden', value: 50, showAtCheckout: false }),
        coupon({ id: 'other_user', value: 40, userIds: ['u2'] }),
      ],
      { userId: 'u1', productId: 'p1', amountPaise: 10_000, now: NOW },
    )
    expect(offers.map((o) => (o.ok ? o.coupon.id : ''))).toEqual(['big', 'small'])
  })

  it('reports the lifecycle state for the admin list', () => {
    expect(couponState(coupon(), NOW)).toBe('active')
    expect(couponState(coupon({ isActive: false }), NOW)).toBe('off')
    expect(couponState(coupon({ endsAt: '2026-12-01T00:00:00.000Z' }), NOW)).toBe('ended')
    expect(couponState(coupon({ maxRedemptions: 1, redeemedBy: ['x'] }), NOW)).toBe('used_up')
    expect(couponState(coupon({ startsAt: '2027-01-01T00:00:00.000Z' }), NOW)).toBe('scheduled')
  })
})
