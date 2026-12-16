import { describe, expect, it } from 'vitest'

import type { Account } from '@/features/auth'
import type { Order } from '@/features/checkout'
import { addDays, DAY_MS } from '@/lib/date'

import { resolveEmails } from './bulk'
import {
  changeLabel,
  dailyRevenue,
  filterOrders,
  renewalRate,
  revenueSummary,
  topProducts,
} from './sales'

const NOW = Date.parse('2026-12-08T06:30:00.000Z') // 12:00 IST

function order(id: string, daysAgo: number, extra: Partial<Order> = {}): Order {
  const createdAt = addDays(NOW, -daysAgo)
  return {
    id,
    userId: 'usr_1',
    productId: 'prd_a',
    productName: 'Course A',
    priceId: 'prc_a',
    planLabel: '30 days',
    amountPaise: 50_000,
    couponCode: null,
    discountPaise: 0,
    status: 'paid',
    createdAt,
    paymentRef: 'pay_x',
    accessUntil: addDays(createdAt, 30),
    refund: null,
    ...extra,
  }
}

describe('revenueSummary', () => {
  it('counts only paid orders, by IST day and month', () => {
    const orders = [
      order('a', 0),
      order('b', 0, { status: 'failed' }),
      order('c', 3),
      order('d', 40),
      order('e', 1, {
        status: 'refunded',
        refund: { at: addDays(NOW, -1), byName: 'A', reason: 'x', amountPaise: 50_000 },
      }),
    ]
    const s = revenueSummary(orders, NOW)
    expect(s.todayPaise).toBe(50_000)
    expect(s.monthPaise).toBe(100_000) // 8 Dec and 5 Dec
    expect(s.last30Paise).toBe(100_000)
    expect(s.previous30Paise).toBe(50_000)
    expect(s.refunds30).toBe(1)
    expect(s.paymentSuccess).toBeCloseTo(3 / 4)
  })
})

describe('dailyRevenue and topProducts', () => {
  it('has one entry per day, including days without sales', () => {
    const days = dailyRevenue([order('a', 0), order('b', 0), order('c', 2)], NOW, 7)
    expect(days).toHaveLength(7)
    expect(days.at(-1)).toEqual({ day: '2026-12-08', amountPaise: 100_000, orders: 2 })
    expect(days.at(-2)?.amountPaise).toBe(0)
  })

  it('ranks products by revenue with their share', () => {
    const top = topProducts(
      [
        order('a', 1),
        order('b', 1, { productId: 'prd_b', productName: 'B', amountPaise: 150_000 }),
      ],
      NOW - 30 * DAY_MS,
    )
    expect(top.map((p) => [p.productId, p.share])).toEqual([
      ['prd_b', 0.75],
      ['prd_a', 0.25],
    ])
  })
})

describe('renewalRate', () => {
  it('is the share of ended paid plans that the same user bought again', () => {
    const orders = [
      order('first', 40), // ended 10 days ago, renewed by 'again'
      order('again', 12),
      order('lapsed', 45, { userId: 'usr_2' }), // ended, not renewed
      order('active', 5, { userId: 'usr_3' }), // not ended yet
    ]
    expect(renewalRate(orders, NOW)).toEqual({ ended: 2, renewed: 1, rate: 0.5 })
  })
})

describe('filterOrders', () => {
  it('filters by status and searches customer, product, code and ids', () => {
    const accounts = [{ id: 'usr_1', name: 'Priya Sharma', email: 'p@x.in' }] as Account[]
    const orders = [
      order('ord_1', 1),
      order('ord_2', 1, { status: 'failed', couponCode: 'WELCOME20' }),
    ]
    expect(filterOrders(orders, accounts, 'failed', '').map((o) => o.id)).toEqual(['ord_2'])
    expect(filterOrders(orders, accounts, 'all', 'priya')).toHaveLength(2)
    expect(filterOrders(orders, accounts, 'all', 'welcome').map((o) => o.id)).toEqual(['ord_2'])
  })

  it('labels the change against the previous period', () => {
    expect(changeLabel(120, 100)).toBe('+20%')
    expect(changeLabel(80, 100)).toBe('−20%')
    expect(changeLabel(80, 0)).toBeNull()
  })
})

describe('resolveEmails', () => {
  it('matches pasted emails case-insensitively and lists the unknown ones', () => {
    const accounts = [
      { id: 'u1', email: 'priya@example.in' },
      { id: 'u2', email: 'rahul@example.in' },
    ] as Account[]
    const result = resolveEmails(
      'Priya@Example.in, rahul@example.in\n\npriya@example.in; who@x.in',
      accounts,
    )
    expect(result.matched.map((a) => a.id)).toEqual(['u1', 'u2'])
    expect(result.unknown).toEqual(['who@x.in'])
  })
})
