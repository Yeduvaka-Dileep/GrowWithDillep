/** Renewals: access that is about to end or recently ended, and reminders sent about it. */
import { isEntitlementActive, type Entitlement } from '@/features/library'
import { DAY_MS } from '@/lib/date'

import type { AuditEntry } from './types'

export type RenewalWindow = '7' | '30' | 'ended'

export const RENEWAL_WINDOW_LABEL: Record<RenewalWindow, string> = {
  '7': 'Ends in 7 days',
  '30': 'Ends in 30 days',
  ended: 'Ended in the last 30 days',
}

/**
 * Access records in a window, soonest end first. `7`/`30`: active and ending within that many days.
 * `ended`: lapsed in the last 30 days and not renewed (the user has no newer access to the same
 * content) — the people worth a win-back offer. Removed access is never included.
 */
export function renewalCandidates(
  entitlements: readonly Entitlement[],
  window: RenewalWindow,
  now: number,
): Entitlement[] {
  const list = entitlements.filter((e) => {
    if (e.status === 'revoked') return false
    const end = Date.parse(e.expiresAt)
    if (window === 'ended') {
      if (end > now || end <= now - 30 * DAY_MS) return false
      return !entitlements.some(
        (other) =>
          other.id !== e.id &&
          other.userId === e.userId &&
          other.resource.id === e.resource.id &&
          isEntitlementActive(other, now),
      )
    }
    return isEntitlementActive(e, now) && end <= now + Number(window) * DAY_MS
  })
  return list.sort((a, b) =>
    window === 'ended'
      ? Date.parse(b.expiresAt) - Date.parse(a.expiresAt)
      : Date.parse(a.expiresAt) - Date.parse(b.expiresAt),
  )
}

/** Entitlement id → when the last reminder was sent (from the activity log). */
export function lastReminders(entries: readonly AuditEntry[]): Map<string, string> {
  const map = new Map<string, string>()
  // Entries are newest first, so the first one seen is the latest.
  for (const entry of entries) {
    if (entry.action !== 'access.reminded') continue
    for (const id of entry.targetIds ?? []) if (!map.has(id)) map.set(id, entry.at)
  }
  return map
}
