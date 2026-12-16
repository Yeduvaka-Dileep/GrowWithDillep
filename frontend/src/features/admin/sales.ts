/**
 * Sales figures for the admin (revenue, top sellers, renewal rate) and the orders list filter.
 * Pure functions of the orders, so the real `/admin/reports/*` endpoints can return the same shapes.
 * Days are Indian Standard Time days.
 */
import type { Account } from '@/features/auth'
import type { Order, OrderStatus } from '@/features/checkout'
import { DAY_MS, toIstDateInput } from '@/lib/date'

/** "YYYY-MM-DD" of a moment in IST. */
export const istDay = (at: string | number) => toIstDateInput(new Date(at).toISOString())

/** Money actually kept: paid orders (refunded orders count as zero). */
const isRevenue = (o: Order) => o.status === 'paid'

const sum = (orders: readonly Order[]) => orders.reduce((total, o) => total + o.amountPaise, 0)

export type RevenueSummary = {
  todayPaise: number
  todayOrders: number
  monthPaise: number
  monthOrders: number
  /** Last 30 days, today included. */
  last30Paise: number
  last30Orders: number
  /** Revenue of the 30 days before that, for the change figure. */
  previous30Paise: number
  /** Average paid order in the last 30 days. */
  averagePaise: number
  refunds30: number
  refunded30Paise: number
  /** Paid ÷ (paid + failed + refunded) attempts in the last 30 days, 0–1; null without attempts. */
  paymentSuccess: number | null
}

export function revenueSummary(orders: readonly Order[], now: number): RevenueSummary {
  const today = istDay(now)
  const month = today.slice(0, 7)
  const from30 = now - 30 * DAY_MS
  const from60 = now - 60 * DAY_MS
  const inLast30 = orders.filter((o) => Date.parse(o.createdAt) > from30)
  const paid30 = inLast30.filter(isRevenue)
  const todays = orders.filter((o) => isRevenue(o) && istDay(o.createdAt) === today)
  const months = orders.filter((o) => isRevenue(o) && istDay(o.createdAt).startsWith(month))
  const previous = orders.filter((o) => {
    const at = Date.parse(o.createdAt)
    return isRevenue(o) && at > from60 && at <= from30
  })
  const refunds = orders.filter((o) => o.refund && Date.parse(o.refund.at) > from30)
  const attempts = inLast30.length
  return {
    todayPaise: sum(todays),
    todayOrders: todays.length,
    monthPaise: sum(months),
    monthOrders: months.length,
    last30Paise: sum(paid30),
    last30Orders: paid30.length,
    previous30Paise: sum(previous),
    averagePaise: paid30.length ? Math.round(sum(paid30) / paid30.length) : 0,
    refunds30: refunds.length,
    refunded30Paise: refunds.reduce((total, o) => total + (o.refund?.amountPaise ?? 0), 0),
    paymentSuccess: attempts
      ? inLast30.filter((o) => o.status !== 'failed').length / attempts
      : null,
  }
}

export type DailyRevenue = { day: string; amountPaise: number; orders: number }

/** Revenue per IST day for the last `days` days (oldest first, days without sales included). */
export function dailyRevenue(orders: readonly Order[], now: number, days = 30): DailyRevenue[] {
  const totals = new Map<string, DailyRevenue>()
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = istDay(now - i * DAY_MS)
    totals.set(day, { day, amountPaise: 0, orders: 0 })
  }
  for (const order of orders) {
    const entry = isRevenue(order) ? totals.get(istDay(order.createdAt)) : undefined
    if (entry) {
      entry.amountPaise += order.amountPaise
      entry.orders += 1
    }
  }
  return [...totals.values()]
}

export type ProductSales = {
  productId: string
  productName: string
  orders: number
  revenuePaise: number
  /** Share of the period's revenue, 0–1. */
  share: number
}

/** Best-selling products by revenue since `since` (ms). */
export function topProducts(orders: readonly Order[], since: number): ProductSales[] {
  const byProduct = new Map<string, ProductSales>()
  let total = 0
  for (const order of orders) {
    if (!isRevenue(order) || Date.parse(order.createdAt) <= since) continue
    const entry = byProduct.get(order.productId) ?? {
      productId: order.productId,
      productName: order.productName,
      orders: 0,
      revenuePaise: 0,
      share: 0,
    }
    entry.orders += 1
    entry.revenuePaise += order.amountPaise
    total += order.amountPaise
    byProduct.set(order.productId, entry)
  }
  return [...byProduct.values()]
    .map((p) => ({ ...p, share: total ? p.revenuePaise / total : 0 }))
    .sort((a, b) => b.revenuePaise - a.revenuePaise)
}

export type RenewalRate = { ended: number; renewed: number; rate: number | null }

/**
 * Of the paid purchases whose access ended in the last `windowDays` days, how many the same user
 * renewed (bought the same product again, before or after the end). Refunded and failed orders are
 * ignored.
 */
export function renewalRate(orders: readonly Order[], now: number, windowDays = 90): RenewalRate {
  const paid = orders.filter(isRevenue)
  const from = now - windowDays * DAY_MS
  let ended = 0
  let renewed = 0
  for (const order of paid) {
    if (!order.accessUntil) continue
    const end = Date.parse(order.accessUntil)
    if (end > now || end <= from) continue
    ended += 1
    const again = paid.some(
      (o) =>
        o.id !== order.id &&
        o.userId === order.userId &&
        o.productId === order.productId &&
        Date.parse(o.createdAt) > Date.parse(order.createdAt),
    )
    if (again) renewed += 1
  }
  return { ended, renewed, rate: ended ? renewed / ended : null }
}

export type OrderFilter = 'all' | OrderStatus

/** Status filter plus search by order id, payment reference, user, product or offer code. */
export function filterOrders(
  orders: readonly Order[],
  accounts: readonly Account[],
  filter: OrderFilter,
  query: string,
): Order[] {
  const q = query.trim().toLowerCase()
  const byId = new Map(accounts.map((a) => [a.id, a]))
  return orders.filter((o) => {
    if (filter !== 'all' && o.status !== filter) return false
    if (!q) return true
    const account = byId.get(o.userId)
    return [
      o.id,
      o.paymentRef,
      o.productName,
      o.couponCode,
      account?.name,
      account?.email,
      account?.phone,
    ]
      .filter(Boolean)
      .some((text) => String(text).toLowerCase().includes(q))
  })
}

/** "+12%" / "−8%" change against the previous period; null when there is nothing to compare. */
export function changeLabel(current: number, previous: number): string | null {
  if (previous === 0) return null
  const change = Math.round(((current - previous) / previous) * 100)
  return `${change >= 0 ? '+' : '−'}${Math.abs(change)}%`
}
