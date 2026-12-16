import type { Account } from '@/features/auth'
import type { Course } from '@/features/catalog'
import type { Coupon, Order } from '@/features/checkout'
import type { Entitlement } from '@/features/library'
import type { Prompt } from '@/features/prompts'
import type { XlsxCell, XlsxSheet } from '@/lib/xlsx'

import type { AbandonedCart } from './engagement'
import type { RevenueReport } from './hooks/useSalesData'
import type { AdminUserRow, AuditEntry } from './types'

/**
 * Excel exports of the admin reports (admin and co-admin: `reports.export`). Pure functions: each
 * returns the sheets for one screen, from the same data the screen shows (its filters applied).
 * Money is in rupees as numbers, dates in India time, so the sheets can be summed and sorted.
 */

type Column<T> = readonly [header: string, value: (row: T) => XlsxCell]

/** A sheet from rows and `[header, value]` columns. */
export function table<T>(
  name: string,
  rows: readonly T[],
  columns: readonly Column<T>[],
): XlsxSheet {
  return { name, rows: [columns.map(([h]) => h), ...rows.map((r) => columns.map(([, v]) => v(r)))] }
}

const IST = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kolkata',
})
/** "11 Dec 2026, 3:45 pm" (India time); empty for no date. */
export const istDateTime = (iso: string | null | undefined): string =>
  iso ? IST.format(new Date(iso)) : ''
/** Paise → rupees (a number Excel can add up). */
export const rupees = (paise: number | null | undefined): number | null =>
  paise === null || paise === undefined ? null : paise / 100

const percent = (share: number | null) => (share === null ? null : Math.round(share * 1000) / 10)

export function revenueSheets(report: RevenueReport): XlsxSheet[] {
  const s = report.summary
  return [
    table(
      'Summary',
      [
        ['Revenue today (₹)', rupees(s.todayPaise)],
        ['Orders today', s.todayOrders],
        ['Revenue this month (₹)', rupees(s.monthPaise)],
        ['Orders this month', s.monthOrders],
        ['Revenue last 30 days (₹)', rupees(s.last30Paise)],
        ['Orders last 30 days', s.last30Orders],
        ['Revenue previous 30 days (₹)', rupees(s.previous30Paise)],
        ['Average order (₹)', rupees(s.averagePaise)],
        ['Refunds last 30 days', s.refunds30],
        ['Refunded last 30 days (₹)', rupees(s.refunded30Paise)],
        ['Payment success (%)', percent(s.paymentSuccess)],
        ['Access ended, last 90 days', report.renewals.ended],
        ['Renewed', report.renewals.renewed],
        ['Renewal rate (%)', percent(report.renewals.rate)],
      ] as const,
      [
        ['Metric', (r) => r[0]],
        ['Value', (r) => r[1]],
      ],
    ),
    table('Revenue by day', report.daily, [
      ['Day (IST)', (d) => d.day],
      ['Revenue (₹)', (d) => rupees(d.amountPaise)],
      ['Orders', (d) => d.orders],
    ]),
    table('Top products', report.top, [
      ['Product', (p) => p.productName],
      ['Orders', (p) => p.orders],
      ['Revenue (₹)', (p) => rupees(p.revenuePaise)],
      ['Share (%)', (p) => percent(p.share)],
    ]),
  ]
}

export function ordersSheet(orders: readonly Order[], accounts: ReadonlyMap<string, Account>) {
  return table('Orders', orders, [
    ['Order', (o) => o.id],
    ['Date (IST)', (o) => istDateTime(o.createdAt)],
    ['Customer', (o) => accounts.get(o.userId)?.name ?? 'Deleted user'],
    ['Email', (o) => accounts.get(o.userId)?.email ?? ''],
    ['Phone', (o) => accounts.get(o.userId)?.phone ?? ''],
    ['Product', (o) => o.productName],
    ['Plan', (o) => o.planLabel],
    ['Amount (₹)', (o) => rupees(o.amountPaise)],
    ['Discount (₹)', (o) => rupees(o.discountPaise)],
    ['Offer code', (o) => o.couponCode ?? ''],
    ['Status', (o) => o.status],
    ['Payment reference', (o) => o.paymentRef ?? ''],
    ['Access until', (o) => istDateTime(o.accessUntil)],
    ['Refund reason', (o) => o.refund?.reason ?? ''],
  ])
}

export function usersSheet(users: readonly AdminUserRow[]) {
  return table('Users', users, [
    ['Name', (u) => u.name],
    ['Email', (u) => u.email],
    ['Phone', (u) => u.phone ?? ''],
    ['Role', (u) => u.adminRole ?? 'learner'],
    ['Status', (u) => u.status],
    ['Active access', (u) => u.activeAccess],
    ['All access', (u) => u.totalAccess],
    ['Joined', (u) => istDateTime(u.createdAt)],
    ['Last active', (u) => istDateTime(u.lastActiveAt)],
  ])
}

export function accessSheet(
  name: string,
  rows: readonly (Entitlement & { lastRemindedAt?: string | null })[],
  accounts: ReadonlyMap<string, Account>,
) {
  return table(name, rows, [
    ['Learner', (e) => accounts.get(e.userId)?.name ?? ''],
    ['Email', (e) => accounts.get(e.userId)?.email ?? ''],
    ['Phone', (e) => accounts.get(e.userId)?.phone ?? ''],
    ['Course', (e) => e.resource.title],
    ['Bought as', (e) => e.productName],
    ['How', (e) => e.source],
    ['Starts', (e) => istDateTime(e.startsAt)],
    ['Ends', (e) => istDateTime(e.expiresAt)],
    ['Last reminder', (e) => istDateTime(e.lastRemindedAt)],
  ])
}

export function cartsSheet(carts: readonly AbandonedCart[]) {
  return table('Abandoned carts', carts, [
    ['Learner', (c) => c.name],
    ['Email', (c) => c.email],
    ['Phone', (c) => c.phone ?? ''],
    ['Plans', (c) => c.lines.map((l) => `${l.productName} (${l.planLabel})`).join('; ')],
    ['Value (₹)', (c) => rupees(c.totalPaise)],
    ['Waiting since', (c) => istDateTime(c.oldestAddedAt)],
  ])
}

export function offersSheet(coupons: readonly Coupon[], productName: (id: string) => string) {
  return table('Offers', coupons, [
    ['Code', (c) => c.code],
    ['Description', (c) => c.description],
    ['Discount', (c) => (c.discountType === 'percent' ? `${c.value}%` : `₹${c.value / 100}`)],
    ['Products', (c) => (c.productIds.length ? c.productIds.map(productName).join('; ') : 'All')],
    ['Only for users', (c) => c.userIds.length || 'Everyone'],
    ['Used', (c) => c.redeemedBy.length],
    ['Limit', (c) => c.maxRedemptions ?? 'Unlimited'],
    ['Starts', (c) => istDateTime(c.startsAt)],
    ['Ends', (c) => istDateTime(c.endsAt)],
    ['Active', (c) => c.isActive],
  ])
}

export function coursesSheet(courses: readonly Course[], name = 'Courses') {
  return table(name, courses, [
    ['Title', (c) => c.title],
    ['Type', (c) => (c.visibility === 'public' ? 'Free' : 'Paid')],
    ['Status', (c) => c.status],
    ['Learners', (c) => c.learnersCount],
    ['Rating', (c) => c.rating],
    ['Ratings', (c) => c.ratingCount],
    ['Lessons', (c) => c.modules.reduce((sum, m) => sum + m.lessons.length, 0)],
    ['Updated', (c) => istDateTime(c.updatedAt)],
  ])
}

export function activitySheet(entries: readonly AuditEntry[]) {
  return table('Activity', entries, [
    ['When (IST)', (e) => istDateTime(e.at)],
    ['Who', (e) => e.actorName],
    ['Role', (e) => e.actorRole ?? ''],
    ['Action', (e) => e.action],
    ['What', (e) => e.summary],
  ])
}

export function promptsSheet(prompts: readonly Prompt[], categoryName: (id: string) => string) {
  return table('Prompts', prompts, [
    ['Title', (p) => p.title],
    ['Category', (p) => categoryName(p.categoryId)],
    ['Format', (p) => p.format],
    ['Status', (p) => p.status],
    ['Featured', (p) => p.isFeatured],
    ['Uses', (p) => p.uses],
    ['Updated', (p) => istDateTime(p.updatedAt)],
  ])
}

/** "orders-2026-12-11" */
export const exportName = (what: string, now = Date.now()) =>
  `${what}-${new Date(now).toISOString().slice(0, 10)}`
