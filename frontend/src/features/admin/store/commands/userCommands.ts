import type { AdminRole } from '@/features/auth'

import { adminCommand } from './adminCommand'

const userPath = (id: string) => `/admin/users/${encodeURIComponent(id)}`
const accessPath = (id: string) => `/admin/access/${encodeURIComponent(id)}`

/** Restrict = block the account (cannot log in, signed out everywhere). Their access is kept. */
export const setUserRestricted = adminCommand(
  'setUserRestricted',
  'users.manage',
  async (
    { userId, restrict, reason = '' }: { userId: string; restrict: boolean; reason?: string },
    { api },
  ) => {
    await api.post(`${userPath(userId)}/restrict`, { restrict, reason: reason.trim() })
  },
)

/** Make someone a co-admin, change their role, or (`role: null`) remove their staff access. */
export const changeStaffRole = adminCommand(
  'changeStaffRole',
  'admins.manage',
  async ({ userId, role }: { userId: string; role: AdminRole | null }, { api }) => {
    await api.put(`${userPath(userId)}/role`, { role })
  },
)

export type GrantAccessInput = {
  userId: string
  resourceId: string
  /** Days of access, or `null` with `fixedEndsAt`. */
  validityDays: number | null
  fixedEndsAt: string | null
  /** Shown to the user in My Library, e.g. "Scholarship access". */
  label: string
}

/** Give a user access by hand. Existing access to the same resource is extended instead. */
export const grantAccess = adminCommand(
  'grantAccess',
  'access.grant',
  async (input: GrantAccessInput, { api }) => {
    await api.post('/admin/access', { ...input, label: input.label.trim() })
  },
)

export const extendAccess = adminCommand(
  'extendAccess',
  'access.grant',
  async ({ entitlementId, days }: { entitlementId: string; days: number }, { api }) => {
    await api.post(`${accessPath(entitlementId)}/extend`, { days })
  },
)

/** Remove access immediately (content locks at once; the record is kept). */
export const revokeAccess = adminCommand(
  'revokeAccess',
  'access.grant',
  async ({ entitlementId }: { entitlementId: string }, { api }) => {
    await api.post(`${accessPath(entitlementId)}/revoke`)
  },
)

export const restoreAccess = adminCommand(
  'restoreAccess',
  'access.grant',
  async ({ entitlementId }: { entitlementId: string }, { api }) => {
    await api.post(`${accessPath(entitlementId)}/restore`)
  },
)
