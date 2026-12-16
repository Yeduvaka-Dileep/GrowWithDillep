import { useState } from 'react'

import { AppButton, AppChip, AppDialog, AppText, AppTextField, Stack } from '@/components/ui'
import { useNow } from '@/hooks'
import { addDays, laterOf } from '@/lib/date'
import { formatDate } from '@/lib/format'
import type { Entitlement } from '@/features/library'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { MAX_GRANT_DAYS } from '../../rules'
import { extendAccess } from '../../store/commands/userCommands'

const QUICK_DAYS = [7, 30, 90, 365] as const

export type ExtendAccessDialogProps = { entitlement: Entitlement; onClose: () => void }

/** Add days to an access period (from its end date, or from today if it already ended). */
export function ExtendAccessDialog({ entitlement, onClose }: ExtendAccessDialogProps) {
  const extend = useAdminCommand(extendAccess, 'Access extended.')
  const [days, setDays] = useState('30')
  const now = useNow()
  const value = Number(days)
  const isValid = /^\d+$/.test(days) && value >= 1 && value <= MAX_GRANT_DAYS
  const newEnd = isValid
    ? addDays(laterOf(new Date(now).toISOString(), entitlement.expiresAt), value)
    : null

  const submit = async () => {
    if (isValid && (await extend.mutateAsync({ entitlementId: entitlement.id, days: value })).ok)
      onClose()
  }

  return (
    <AppDialog
      open
      onClose={onClose}
      maxWidth="xs"
      title={`Extend ${entitlement.resource.title}`}
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton
            variant="contained"
            loading={extend.isPending}
            disabled={!isValid}
            onClick={submit}
          >
            Extend
          </AppButton>
        </>
      }
    >
      <Stack spacing={2}>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {QUICK_DAYS.map((d) => (
            <AppChip
              key={d}
              label={`+${d} days`}
              color={days === String(d) ? 'primary' : 'default'}
              onClick={() => setDays(String(d))}
            />
          ))}
        </Stack>
        <AppTextField
          label="Days to add"
          value={days}
          onChange={(event) => setDays(event.target.value)}
          error={!isValid}
          helperText={isValid ? ' ' : `Enter 1–${MAX_GRANT_DAYS} days`}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
        <AppText variant="body2" color="text.secondary" role="status">
          Ends now: {formatDate(entitlement.expiresAt)}
          {newEnd ? ` → new end: ${formatDate(newEnd)}` : ''}
        </AppText>
      </Stack>
    </AppDialog>
  )
}
