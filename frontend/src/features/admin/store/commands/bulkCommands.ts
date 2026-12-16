import type { BulkResult, UserBatch } from '../../types'
import { newId } from '../../utils'
import { adminCommand } from './adminCommand'

export type BulkAccessAction = 'grant' | 'extend' | 'revoke'

export type BulkAccessInput = {
  userIds: string[]
  action: BulkAccessAction
  resourceId: string
  /** `grant`/`extend`: days; `grant` may use `fixedEndsAt` instead. */
  validityDays: number | null
  fixedEndsAt: string | null
  /** `grant`: shown to the users in My Library. */
  label: string
}

/**
 * Give, extend or remove access to one course or section for many users at once
 * (`POST /admin/bulk/access`). The server checks each user like a single change; the ones that
 * cannot be changed are skipped with the reason, and the rest are done.
 */
export const bulkAccess = adminCommand(
  'bulkAccess',
  'access.grant',
  (input: BulkAccessInput, { api }) =>
    api.post<BulkResult>('/admin/bulk/access', { ...input, label: input.label.trim() }),
)

/** Restrict or unrestrict many accounts (owners only). Staff and your own account are skipped. */
export const bulkRestrict = adminCommand(
  'bulkRestrict',
  'users.manage',
  (
    { userIds, restrict, reason = '' }: { userIds: string[]; restrict: boolean; reason?: string },
    { api },
  ) => api.post<BulkResult>('/admin/bulk/restrict', { userIds, restrict, reason: reason.trim() }),
)

/** Create (`id: null`) or update a saved group of users (`PUT /admin/batches/:id`). */
export const saveBatch = adminCommand(
  'saveBatch',
  'access.grant',
  ({ id, name, userIds }: { id: string | null; name: string; userIds: string[] }, { api }) =>
    api.put<UserBatch>(`/admin/batches/${encodeURIComponent(id ?? newId('bat'))}`, {
      name: name.trim(),
      userIds: [...new Set(userIds)],
    }),
)

/** Deletes the group only: the people and their access stay. */
export const deleteBatch = adminCommand(
  'deleteBatch',
  'access.grant',
  async ({ id }: { id: string; name: string }, { api }) => {
    await api.delete(`/admin/batches/${encodeURIComponent(id)}`)
  },
)
