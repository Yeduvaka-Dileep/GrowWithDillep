import { addDays, daysUntil, laterOf } from '@/lib/date'

import type {
  AccessInfo,
  AccessTarget,
  Entitlement,
  EntitlementState,
  ResourceRef,
  Viewer,
} from './types'

/** Where a library item leads: a course page, or the catalogue for section-wide passes. */
export function resourceHref(resource: ResourceRef): string {
  return resource.type === 'course' ? `/courses/${resource.slug}` : '/courses'
}

/** Where "Continue" goes: the course player (lessons open inside the account only). */
export function learnHref(resource: ResourceRef): string {
  return resource.type === 'course' ? `/learn/${resource.slug}` : '/courses'
}

/** Access with this many days or fewer left is shown as "expiring" (matches the 7-day reminder email). */
export const EXPIRING_SOON_DAYS = 7

const time = (iso: string) => new Date(iso).getTime()

/** Active = not revoked AND startsAt ≤ now < expiresAt. Checked live, never by a background job. */
export function isEntitlementActive(entitlement: Entitlement, now: number): boolean {
  return (
    entitlement.status === 'active' &&
    time(entitlement.startsAt) <= now &&
    now < time(entitlement.expiresAt)
  )
}

/** An entitlement on a resource covers everything below it in the tree (materialised-path prefix). */
export function entitlementCovers(entitlement: Entitlement, resourcePath: string): boolean {
  return resourcePath.startsWith(entitlement.resource.path)
}

export function entitlementState(entitlement: Entitlement, now: number): EntitlementState {
  if (entitlement.status === 'revoked') return 'revoked'
  if (now < time(entitlement.startsAt)) return 'scheduled'
  if (now >= time(entitlement.expiresAt)) return 'expired'
  return daysUntil(entitlement.expiresAt, now) <= EXPIRING_SOON_DAYS ? 'expiring' : 'active'
}

/**
 * Renewal rule (ARCHITECTURE §6.4): new expiry = max(now, current expiry) + validity, so renewing early
 * never loses paid days. A fixed end date ("valid until exam day") overrides the duration.
 */
export function calculateNewExpiry(params: {
  currentExpiresAt?: string | null
  validityDays: number | null
  fixedEndsAt?: string | null
  now: number
}): string {
  const { currentExpiresAt, validityDays, fixedEndsAt, now } = params
  const nowIso = new Date(now).toISOString()
  if (fixedEndsAt) return currentExpiresAt ? laterOf(fixedEndsAt, currentExpiresAt) : fixedEndsAt
  const base = currentExpiresAt ? laterOf(nowIso, currentExpiresAt) : nowIso
  return addDays(base, validityDays ?? 0)
}

/**
 * The client copy of `can_access(user, resource)` (ARCHITECTURE §6.3), used for badges and buttons.
 * The server repeats this check on every request; the UI never relies on it for security.
 */
export function computeAccess(params: {
  target: AccessTarget
  viewer: Viewer
  entitlements: readonly Entitlement[]
  now: number
}): AccessInfo {
  const { target, viewer, entitlements, now } = params

  if (target.visibility === 'hidden') {
    return viewer?.isAdmin ? { state: 'admin', canView: true } : { state: 'hidden', canView: false }
  }
  if (viewer?.isAdmin) return { state: 'admin', canView: true }
  if (target.visibility === 'public') return { state: 'public', canView: true }
  if (target.isPreview) return { state: 'preview', canView: true }
  if (!viewer) return { state: 'login_required', canView: false }
  if (target.visibility === 'members') return { state: 'members', canView: true }

  const covering = entitlements.filter(
    (e) => e.userId === viewer.userId && entitlementCovers(e, target.path),
  )
  const active = covering.filter((e) => isEntitlementActive(e, now))
  if (active.length > 0) {
    // Several entitlements may cover the same resource (course + all-access pass): the latest wins.
    const expiresAt = active.map((e) => e.expiresAt).reduce(laterOf)
    const daysLeft = daysUntil(expiresAt, now)
    return {
      state: daysLeft <= EXPIRING_SOON_DAYS ? 'expiring' : 'owned',
      canView: true,
      expiresAt,
      daysLeft,
    }
  }

  const lapsed = covering.filter((e) => e.status === 'active' && time(e.expiresAt) <= now)
  if (lapsed.length > 0) {
    return {
      state: 'expired',
      canView: false,
      expiresAt: lapsed.map((e) => e.expiresAt).reduce(laterOf),
    }
  }
  return { state: 'locked', canView: false }
}
