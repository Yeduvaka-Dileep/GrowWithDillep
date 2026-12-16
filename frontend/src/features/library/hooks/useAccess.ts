import { useMemo } from 'react'

import { useAuth } from '@/features/auth'
import { useNow } from '@/hooks'
import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppSelector } from '@/store'

import { selectEntitlementsForUser, selectRenewableEntitlement } from '../store/entitlementsSlice'
import type { AccessInfo, AccessTarget, Entitlement, Viewer } from '../types'
import { computeAccess } from '../utils'

/** The viewer as the access rules see it (`null` = visitor). */
export function useViewer(): Viewer {
  const { user, isAdmin } = useAuth()
  return useMemo(() => (user ? { userId: user.id, isAdmin } : null), [user, isAdmin])
}

/**
 * The signed-in user's entitlements (My Library), loaded by `/bootstrap` (`me.entitlements`).
 */
export function useMyEntitlements(): QueryResult<Entitlement[]> {
  const { user, status } = useAuth()
  const items = useAppSelector((state) => selectEntitlementsForUser(state, user?.id))
  const result = useServerQuery(items)
  return status === 'unknown' ? { ...result, data: undefined, isPending: true } : result
}

/**
 * Access to one resource for the current viewer. Recomputed every minute, so an open page flips to
 * "Expired" on time. `undefined` while the target is unknown or the session is still restoring.
 */
export function useAccess(target: AccessTarget | undefined): AccessInfo | undefined {
  const { status } = useAuth()
  const viewer = useViewer()
  const entitlements = useAppSelector((state) => selectEntitlementsForUser(state, viewer?.userId))
  const now = useNow()
  // Depend on the target's values, so callers may pass a fresh object each render.
  const path = target?.path
  const visibility = target?.visibility
  const isPreview = target?.isPreview
  return useMemo(() => {
    if (path === undefined || visibility === undefined || status === 'unknown') return undefined
    return computeAccess({ target: { path, visibility, isPreview }, viewer, entitlements, now })
  }, [path, visibility, isPreview, status, viewer, entitlements, now])
}

/** The entitlement a purchase of `resourceId` would renew (shows the new expiry before paying). */
export function useRenewableEntitlement(resourceId: string | undefined): Entitlement | undefined {
  const viewer = useViewer()
  return useAppSelector((state) =>
    resourceId ? selectRenewableEntitlement(state, viewer?.userId, resourceId) : undefined,
  )
}
