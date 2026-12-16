import type { Account } from '@/features/auth'
import type { Course } from '@/features/catalog'
import { entitlementState, isEntitlementActive, type Entitlement } from '@/features/library'

import type { AdminUserRow, UserFilter } from './types'

/** "SSC CGL 2027 — Complete!" → "ssc-cgl-2027-complete" */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** Short unique id with a prefix, e.g. `crs_k3j9x2`. The server assigns UUIDs in the real app. */
export function newId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
}

export const RUPEES_PATTERN = /^\d{1,7}(\.\d{1,2})?$/

/** "499.5" → 49950. Money is always stored in paise (integers). */
export function rupeesToPaise(rupees: string): number {
  const [whole = '0', fraction = ''] = rupees.trim().split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2))
}

/** 49950 → "499.50"; 49900 → "499" (for form inputs). */
export function paiseToRupees(paise: number): string {
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2)
}

/** 1536 → "1.5 KB" */
export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`
}

export function buildUserRows(
  accounts: readonly Account[],
  entitlements: readonly Entitlement[],
  now: number,
): AdminUserRow[] {
  const byUser = new Map<string, Entitlement[]>()
  for (const entitlement of entitlements) {
    byUser.set(entitlement.userId, [...(byUser.get(entitlement.userId) ?? []), entitlement])
  }
  return accounts.map((account) => {
    const own = byUser.get(account.id) ?? []
    return {
      ...account,
      activeAccess: own.filter((e) => isEntitlementActive(e, now)).length,
      totalAccess: own.length,
    }
  })
}

export function matchesUserFilter(row: AdminUserRow, filter: UserFilter): boolean {
  switch (filter) {
    case 'customers':
      return row.activeAccess > 0
    case 'members':
      return !row.adminRole && row.activeAccess === 0
    case 'staff':
      return row.adminRole !== null
    case 'restricted':
      return row.status === 'blocked'
    case 'all':
      return true
  }
}

export function searchUsers(rows: readonly AdminUserRow[], q: string): AdminUserRow[] {
  const query = q.trim().toLowerCase()
  if (!query) return [...rows]
  return rows.filter((row) =>
    `${row.name} ${row.email} ${row.phone ?? ''}`.toLowerCase().includes(query),
  )
}

/** Counts for the dashboard. */
export function dashboardStats(params: {
  accounts: readonly Account[]
  entitlements: readonly Entitlement[]
  courses: readonly Course[]
  now: number
}) {
  const { accounts, entitlements, courses, now } = params
  const rows = buildUserRows(accounts, entitlements, now)
  const states = entitlements.map((e) => entitlementState(e, now))
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000
  return {
    users: accounts.length,
    customers: rows.filter((r) => r.activeAccess > 0).length,
    newUsers: accounts.filter((a) => Date.parse(a.createdAt) >= thirtyDaysAgo).length,
    restricted: accounts.filter((a) => a.status === 'blocked').length,
    staff: accounts.filter((a) => a.adminRole !== null).length,
    activeAccess: states.filter((s) => s === 'active' || s === 'expiring').length,
    expiringSoon: states.filter((s) => s === 'expiring').length,
    published: courses.filter((c) => c.status === 'published').length,
    drafts: courses.filter((c) => c.status === 'draft').length,
    disabled: courses.filter((c) => c.status === 'archived').length,
  }
}
