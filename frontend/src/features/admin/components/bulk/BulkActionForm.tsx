import {
  AppSelect,
  AppTextField,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  type AppSelectOption,
} from '@/components/ui'
import type { ResourceRef } from '@/features/library'

import {
  BULK_ACTION_LABEL,
  needsContent,
  validateBulk,
  type BulkAction,
  type BulkActionValues,
} from './bulkAction'

export type BulkActionFormProps = {
  values: BulkActionValues
  onChange: (values: BulkActionValues) => void
  resources: readonly ResourceRef[]
  /** Owners only (`users.manage`). */
  canRestrict: boolean
  /** Show errors (after the first attempt to run). */
  showErrors: boolean
}

/** What to do to the chosen people. */
export function BulkActionForm({
  values: v,
  onChange,
  resources,
  canRestrict,
  showErrors,
}: BulkActionFormProps) {
  const set = (patch: Partial<BulkActionValues>) => onChange({ ...v, ...patch })
  const errors = showErrors ? validateBulk(v) : {}
  const actions: AppSelectOption<BulkAction>[] = (Object.keys(BULK_ACTION_LABEL) as BulkAction[])
    .filter((a) => canRestrict || !a.includes('restrict'))
    .map((a) => ({ value: a, label: BULK_ACTION_LABEL[a] }))

  return (
    <Stack spacing={2}>
      <AppSelect<BulkAction>
        label="Action"
        value={v.action}
        options={actions}
        onChange={(action) => set({ action })}
      />
      {needsContent(v.action) ? (
        <AppSelect
          label="Content"
          required
          value={v.resourceId}
          error={Boolean(errors.resourceId)}
          helperText={errors.resourceId}
          onChange={(resourceId) => set({ resourceId })}
          options={resources.map((r) => ({
            value: r.id,
            label: r.type === 'section' ? `${r.title} (whole section)` : r.title,
          }))}
        />
      ) : null}
      {v.action === 'grant' ? (
        <ToggleButtonGroup
          size="small"
          exclusive
          value={v.durationType}
          onChange={(_, durationType: 'days' | 'fixed' | null) =>
            durationType && set({ durationType })
          }
          aria-label="Access lasts"
        >
          <ToggleButton value="days">For a number of days</ToggleButton>
          <ToggleButton value="fixed">Until a date</ToggleButton>
        </ToggleButtonGroup>
      ) : null}
      {v.action === 'extend' || (v.action === 'grant' && v.durationType === 'days') ? (
        <AppTextField
          label={v.action === 'extend' ? 'Days to add' : 'Days'}
          value={v.days}
          onChange={(event) => set({ days: event.target.value.trim() })}
          error={Boolean(errors.days)}
          helperText={
            errors.days ?? 'Added after the current end date if they already have access.'
          }
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
      ) : null}
      {v.action === 'grant' && v.durationType === 'fixed' ? (
        <AppTextField
          label="Last day of access"
          type="date"
          value={v.endsOn}
          onChange={(event) => set({ endsOn: event.target.value })}
          error={Boolean(errors.endsOn)}
          helperText={errors.endsOn ?? 'Access ends at 23:59 IST.'}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      ) : null}
      {v.action === 'grant' ? (
        <AppTextField
          label="Label shown to the users"
          placeholder="Hyderabad evening batch"
          value={v.label}
          onChange={(event) => set({ label: event.target.value })}
          helperText="Optional. Appears in their library."
        />
      ) : null}
      {v.action === 'restrict' ? (
        <AppTextField
          label="Reason"
          required
          value={v.reason}
          onChange={(event) => set({ reason: event.target.value })}
          error={Boolean(errors.reason)}
          helperText={errors.reason ?? 'Kept in the activity log. They will not be able to log in.'}
        />
      ) : null}
    </Stack>
  )
}
