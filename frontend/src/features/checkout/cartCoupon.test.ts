import { describe, expect, it } from 'vitest'

import type { Coupon } from './types'
import { evaluateCartCoupon } from './utils'

const coupon = (patch: Partial<Coupon>): Coupon => ({
  id: 'cpn',
  code: 'CODE',
  description: '',
  discountType: 'percent',
  value: 10,
  productIds: [],
  userIds: [],
  startsAt: null,
  endsAt: null,
  maxRedemptions: null,
  redeemedBy: [],
  showAtCheckout: false,
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...patch,
})

const lines = [
  { productId: 'a', amountPaise: 100_000 },
  { productId: 'b', amountPaise: 50_000 },
]
const now = Date.parse('2026-12-09T00:00:00.000Z')

describe('cart coupons', () => {
  it('applies a percent offer to every plan', () => {
    const check = evaluateCartCoupon({ coupon: coupon({}), userId: 'u', lines, now })
    expect(check).toMatchObject({ ok: true, perLine: [10_000, 5_000], discountPaise: 15_000 })
  })

  it('applies a flat offer once, to the most expensive plan it is valid for', () => {
    const check = evaluateCartCoupon({
      coupon: coupon({ discountType: 'flat', value: 20_000 }),
      userId: 'u',
      lines,
      now,
    })
    expect(check).toMatchObject({ ok: true, perLine: [20_000, 0], discountPaise: 20_000 })
  })

  it('applies a product-limited offer only to that product', () => {
    const check = evaluateCartCoupon({
      coupon: coupon({ productIds: ['b'] }),
      userId: 'u',
      lines,
      now,
    })
    expect(check).toMatchObject({ ok: true, perLine: [0, 5_000] })
  })

  it('explains when no plan in the cart can use the code', () => {
    expect(
      evaluateCartCoupon({ coupon: coupon({ productIds: ['z'] }), userId: 'u', lines, now }),
    ).toEqual({ ok: false, reason: 'This code does not apply to the plans in your cart.' })
    expect(
      evaluateCartCoupon({ coupon: coupon({ redeemedBy: ['u'] }), userId: 'u', lines, now }),
    ).toEqual({ ok: false, reason: 'You have already used this code.' })
  })
})
