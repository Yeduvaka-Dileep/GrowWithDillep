/**
 * MOCK "orders table": what `/admin/orders` (and `/me/orders` per user) would return. Dates are
 * relative to page load, so revenue for today, this month and the last 90 days always has data.
 * Ids, users and prices match the auth, catalog and library mocks (the orders behind the library's
 * mock entitlements are here too). Amounts in paise.
 */
import { addDays } from '@/lib/date'

import type { Order } from '@/features/checkout/types'

/** Price snapshot: product id, product name, price id, plan label, rupees, days of access. */
const PLANS = {
  ssc30: ['prd_ssc_cgl', 'SSC CGL 2027 — Complete Course', 'prc_ssc_30', '30 days', 399, 30],
  ssc180: ['prd_ssc_cgl', 'SSC CGL 2027 — Complete Course', 'prc_ssc_180', '180 days', 1499, 180],
  bank90: ['prd_banking_po', 'Banking PO — Prelims + Mains', 'prc_bank_90', '90 days', 999, 90],
  bank365: ['prd_banking_po', 'Banking PO — Prelims + Mains', 'prc_bank_365', '1 year', 2499, 365],
  reason60: ['prd_reasoning', 'Logical Reasoning Masterclass', 'prc_reason_60', '60 days', 499, 60],
  eng30: ['prd_spoken_english', 'Spoken English with Confidence', 'prc_eng_30', '30 days', 299, 30],
  eng90: ['prd_spoken_english', 'Spoken English with Confidence', 'prc_eng_90', '90 days', 699, 90],
  py90: ['prd_python', 'Python for Absolute Beginners', 'prc_py_90', '90 days', 1299, 90],
} as const

type Plan = keyof typeof PLANS

const now = Date.now()

function order(
  id: string,
  userId: string,
  plan: Plan,
  daysAgo: number,
  extra: { status?: 'failed' | 'refunded'; coupon?: [string, number]; reason?: string } = {},
): Order {
  const [productId, productName, priceId, planLabel, rupees, days] = PLANS[plan]
  const createdAt = addDays(now, -daysAgo)
  const discountPaise = extra.coupon?.[1] ?? 0
  const amountPaise = rupees * 100 - discountPaise
  const failed = extra.status === 'failed'
  return {
    id,
    userId,
    productId,
    productName,
    priceId,
    planLabel,
    amountPaise,
    couponCode: extra.coupon?.[0] ?? null,
    discountPaise,
    status: extra.status ?? 'paid',
    createdAt,
    paymentRef: failed ? null : `pay_MOCK${id.slice(4)}`,
    accessUntil: failed ? null : addDays(createdAt, days),
    refund:
      extra.status === 'refunded'
        ? {
            at: addDays(createdAt, 2),
            byName: 'Anita Rao',
            reason: extra.reason ?? 'Requested within 7 days',
            amountPaise,
          }
        : null,
  }
}

/** Newest first, like the API. */
export const MOCK_ORDERS: Order[] = [
  order('ord_t0a1b2', 'usr_1007', 'reason60', 0),
  order('ord_t0c3d4', 'usr_1003', 'eng90', 0),
  order('ord_t0e5f6', 'usr_1008', 'py90', 0, { status: 'failed' }),
  order('ord_t1a2b3', 'usr_1005', 'ssc30', 1),
  order('ord_t2c4d6', 'usr_1001', 'reason60', 2),
  order('ord_t3e6f8', 'usr_1009', 'eng30', 3, { status: 'failed' }),
  order('ord_t4g8h0', 'usr_1002', 'bank90', 4, { coupon: ['WELCOME20', 19980] }),
  order('ord_t6j1k2', 'usr_1003', 'reason60', 6),
  order('ord_t8l3m4', 'usr_1005', 'py90', 8, { status: 'refunded', reason: 'Bought by mistake' }),
  order('ord_t9n5p6', 'usr_1007', 'eng30', 9),
  order('ord_tbq7r8', 'usr_1001', 'eng90', 11, { coupon: ['WELCOME20', 13980] }),
  order('ord_tcs9t0', 'usr_1004', 'bank90', 12, { status: 'failed' }),
  order('ord_tdu1v2', 'usr_1004', 'bank90', 12),
  order('ord_tfw3x4', 'usr_1002', 'ssc30', 14),
  order('ord_thy5z6', 'usr_1003', 'ssc180', 17),
  order('ord_tja7b8', 'usr_1005', 'eng90', 19),
  order('ord_tlc9d0', 'usr_1003', 'reason60', 21),
  order('ord_tne1f2', 'usr_1001', 'py90', 23),
  order('ord_1j2k3l', 'usr_1006', 'bank90', 30),
  order('ord_trj5k6', 'usr_1002', 'eng30', 33),
  order('ord_ttl7m8', 'usr_1005', 'eng90', 40),
  order('ord_2b6x4p', 'usr_student', 'eng30', 42),
  order('ord_6f7g8h', 'usr_1004', 'ssc30', 45, { coupon: ['DIWALI50', 19950] }),
  order('ord_tvn9p0', 'usr_1001', 'ssc30', 49),
  order('ord_twq1r2', 'usr_1002', 'reason60', 53, { status: 'failed' }),
  order('ord_txs3t4', 'usr_1003', 'eng30', 58),
  order('ord_tyu5v6', 'usr_1005', 'eng30', 70),
  order('ord_tzw7x8', 'usr_1003', 'reason60', 80),
  order('ord_3c4d5e', 'usr_1002', 'py90', 84),
  order('ord_7d1m9q', 'usr_student', 'bank90', 86),
  order('ord_u1a2b3', 'usr_1004', 'eng30', 95, {
    status: 'refunded',
    reason: 'Payment taken twice',
  }),
  order('ord_8f3k2a', 'usr_student', 'ssc180', 120),
  order('ord_u2c3d4', 'usr_student', 'ssc30', 150),
  order('ord_9a1b2c', 'usr_1001', 'bank365', 200),
]
