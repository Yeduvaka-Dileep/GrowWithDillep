import { useState } from 'react'

import {
  AppButton,
  AppDialog,
  AppText,
  AppTextField,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from '@/components/ui'
import { pluralize } from '@/lib/format'

import { MAX_GRANT_DAYS } from '../../rules'

export type BulkExtendDialogProps = {
  count: number
  loading: boolean
  onConfirm: (days: number) => void
  onClose: () => void
}

const PRESETS = ['7', '15', '30', '90']

/** Asks how many days to add to the selected access. */
export function BulkExtendDialog({ count, loading, onConfirm, onClose }: BulkExtendDialogProps) {
  const [days, setDays] = useState('7')
  const value = Number(days)
  const valid = /^\d+$/.test(days) && value >= 1 && value <= MAX_GRANT_DAYS
  return (
    <AppDialog
      open
      onClose={onClose}
      maxWidth="xs"
      title={`Extend access for ${pluralize(count, 'person', 'people')}`}
      actions={
        <>
          <AppButton onClick={onClose} disabled={loading}>
            Cancel
          </AppButton>
          <AppButton
            variant="contained"
            loading={loading}
            disabled={!valid}
            onClick={() => onConfirm(value)}
          >
            Add {valid ? pluralize(value, 'day') : 'days'}
          </AppButton>
        </>
      }
    >
      <Stack spacing={2}>
        <AppText variant="body2" color="text.secondary">
          Days are added after each person’s current end date (or from today if it has passed).
        </AppText>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={PRESETS.includes(days) ? days : null}
          onChange={(_, v: string | null) => v && setDays(v)}
          aria-label="Quick choice"
        >
          {PRESETS.map((p) => (
            <ToggleButton key={p} value={p}>
              {p} days
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <AppTextField
          label="Days to add"
          value={days}
          onChange={(event) => setDays(event.target.value.trim())}
          error={!valid}
          helperText={valid ? ' ' : `1–${MAX_GRANT_DAYS} days`}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
      </Stack>
    </AppDialog>
  )
}
