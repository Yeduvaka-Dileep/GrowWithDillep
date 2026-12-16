/** The bulk access form's values, labels and validation. */
import { MAX_GRANT_DAYS } from '../../rules'

export type BulkAction = 'grant' | 'extend' | 'revoke' | 'restrict' | 'unrestrict'

export type BulkActionValues = {
  action: BulkAction
  resourceId: string
  durationType: 'days' | 'fixed'
  days: string
  endsOn: string
  label: string
  reason: string
}

export const BULK_DEFAULTS: BulkActionValues = {
  action: 'grant',
  resourceId: '',
  durationType: 'days',
  days: '30',
  endsOn: '',
  label: '',
  reason: '',
}

export const BULK_ACTION_LABEL: Record<BulkAction, string> = {
  grant: 'Give access',
  extend: 'Extend access',
  revoke: 'Remove access',
  restrict: 'Restrict accounts',
  unrestrict: 'Lift restriction',
}

export const needsContent = (a: BulkAction) => a === 'grant' || a === 'extend' || a === 'revoke'

/** Field errors, or an empty object when the form can be run. */
export function validateBulk(v: BulkActionValues): Partial<Record<keyof BulkActionValues, string>> {
  const errors: Partial<Record<keyof BulkActionValues, string>> = {}
  if (needsContent(v.action) && !v.resourceId) errors.resourceId = 'Choose a course or section'
  const usesDays = v.action === 'extend' || (v.action === 'grant' && v.durationType === 'days')
  const days = Number(v.days)
  if (usesDays && (!/^\d+$/.test(v.days) || days < 1 || days > MAX_GRANT_DAYS)) {
    errors.days = `1–${MAX_GRANT_DAYS} days`
  }
  if (v.action === 'grant' && v.durationType === 'fixed' && !v.endsOn) {
    errors.endsOn = 'Pick the last day of access'
  }
  if (v.action === 'restrict' && v.reason.trim().length < 5) {
    errors.reason = 'At least 5 characters'
  }
  return errors
}
