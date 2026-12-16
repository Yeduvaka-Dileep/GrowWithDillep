import type { BulkResult } from '../../types'
import { adminCommand } from './adminCommand'

/**
 * Emails a renewal reminder (with a link to renew) to the owners of these access records
 * (`POST /admin/renewals/reminders`): one email per person, restricted accounts and removed
 * access skipped. The activity log records it, so the renewals list shows the last reminder.
 */
export const sendRenewalReminders = adminCommand(
  'sendRenewalReminders',
  'access.grant',
  ({ entitlementIds }: { entitlementIds: string[] }, { api }) =>
    api.post<BulkResult>('/admin/renewals/reminders', { entitlementIds }),
)

/** Adds the same number of days to many access records (renewal rule: from the later of now/end). */
export const bulkExtendAccess = adminCommand(
  'bulkExtendAccess',
  'access.grant',
  ({ entitlementIds, days }: { entitlementIds: string[]; days: number }, { api }) =>
    api.post<BulkResult>('/admin/renewals/extend', { entitlementIds, days }),
)
