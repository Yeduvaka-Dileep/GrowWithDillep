/** MOCK "server" data: offers as `/admin/coupons` would return them. Dates relative to page load. */
import { addDays } from '@/lib/date'

import type { Coupon } from '@/features/checkout/types'

const now = Date.now()

const base = {
  productIds: [],
  userIds: [],
  startsAt: null,
  endsAt: null,
  maxRedemptions: null,
  redeemedBy: [],
  showAtCheckout: false,
  isActive: true,
  createdAt: addDays(now, -30),
} satisfies Partial<Coupon>

export const MOCK_COUPONS: Coupon[] = [
  {
    ...base,
    id: 'cpn_welcome',
    code: 'WELCOME20',
    description: 'Welcome offer: 20% off any plan',
    discountType: 'percent',
    value: 20,
    showAtCheckout: true,
    redeemedBy: ['usr_1001', 'usr_1002'],
  },
  {
    ...base,
    id: 'cpn_priya',
    code: 'PRIYA30',
    description: 'Loyalty offer for Priya: 30% off a renewal',
    discountType: 'percent',
    value: 30,
    userIds: ['usr_student'],
    showAtCheckout: true,
    endsAt: addDays(now, 14),
  },
  {
    ...base,
    id: 'cpn_diwali',
    code: 'DIWALI50',
    description: 'Diwali sale: 50% off',
    discountType: 'percent',
    value: 50,
    startsAt: addDays(now, -60),
    endsAt: addDays(now, -40),
    redeemedBy: ['usr_1004'],
  },
]
