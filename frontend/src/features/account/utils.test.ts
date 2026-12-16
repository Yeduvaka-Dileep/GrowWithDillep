import { describe, expect, it } from 'vitest'

import { EMPTY_PROFILE } from '@/features/auth'
import type { Order } from '@/features/checkout'

import {
  checkAvatarFile,
  goalsFromProfile,
  orderTotals,
  profileCompleteness,
  profileFromGoals,
} from './utils'

const order = (status: Order['status'], amountPaise: number, discountPaise = 0): Order => ({
  id: `ord_${status}_${amountPaise}`,
  userId: 'u',
  productId: 'p',
  productName: 'P',
  priceId: 'pr',
  planLabel: '90 days',
  amountPaise,
  couponCode: discountPaise ? 'CODE' : null,
  discountPaise,
  status,
  createdAt: '2026-12-01T00:00:00.000Z',
  paymentRef: status === 'failed' ? null : 'pay_x',
  accessUntil: null,
  refund: null,
})

describe('account utils', () => {
  it('counts only paid, unrefunded money as spent, and the offer savings', () => {
    expect(
      orderTotals([order('paid', 99900, 20000), order('refunded', 49900), order('failed', 1000)]),
    ).toEqual({ savedPaise: 20000, paid: 1, refunded: 1, failed: 1 })
  })

  it('maps goals between the form and the stored profile ("" = not answered)', () => {
    const form = goalsFromProfile(EMPTY_PROFILE, ['cat_govt'])
    expect(form).toMatchObject({ interests: ['cat_govt'], state: '', learnerType: '' })
    expect(profileFromGoals({ ...form, city: '  Pune ', learnerType: 'student' })).toMatchObject({
      interests: ['cat_govt'],
      city: 'Pune',
      learnerType: 'student',
      state: null,
      qualification: null,
    })
  })

  it('measures profile completeness', () => {
    expect(profileCompleteness({ phone: null, profile: EMPTY_PROFILE })).toBe(0)
    expect(
      profileCompleteness({
        phone: '+91 98450 12345',
        profile: {
          ...EMPTY_PROFILE,
          interests: ['x'],
          learnerType: 'student',
          qualification: 'graduate',
          state: 'Goa',
          targetExam: 'SSC',
          avatarUrl: 'blob:x',
        },
      }),
    ).toBe(100)
  })

  it('accepts JPG/PNG/WebP photos up to 2 MB and refuses SVG', () => {
    expect(checkAvatarFile({ type: 'image/png', size: 1024 })).toBeNull()
    expect(checkAvatarFile({ type: 'image/svg+xml', size: 10 })).toMatch(/JPG, PNG or WebP/)
    expect(checkAvatarFile({ type: 'image/jpeg', size: 3 * 1024 * 1024 })).toMatch(/2 MB/)
  })
})
