import { Navigate, Outlet, useLocation } from 'react-router'

import { NotFoundView, RouteFallback } from '@/components/feedback'

import { useAuth } from '../hooks/useAuth'
import type { Permission } from '../types'

/**
 * Route guard: only signed-in users see the child routes; others go to /login?next=<here>.
 * Guards are for UX only — the server checks every request again.
 */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'unknown') return <RouteFallback />
  if (status === 'anonymous') {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }
  return <Outlet />
}

export type RequireAdminProps = {
  /** Permission needed for this area; any admin passes when omitted. */
  permission?: Permission
}

/** Route guard for the admin area. Non-admins get a 404 so the area is not advertised. */
export function RequireAdmin({ permission }: RequireAdminProps) {
  const { status, isAdmin, can } = useAuth()
  const location = useLocation()
  if (status === 'unknown') return <RouteFallback />
  if (status === 'anonymous') {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  }
  if (!isAdmin || (permission && !can(permission))) return <NotFoundView />
  return <Outlet />
}
