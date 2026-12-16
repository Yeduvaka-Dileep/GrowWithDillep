import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'

import { AppAlert, AppButton, AppDialog, Stack } from '@/components/ui'
import { FormSelect, FormTextField } from '@/components/ui/form'
import type { Account } from '@/features/auth'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useCatalogLookups } from '../../hooks/useAdminData'
import { grantAccess } from '../../store/commands/userCommands'
import { GRANT_DEFAULTS, grantSchema, toGrantInput, type GrantFormValues } from './grantSchema'

export type GrantAccessDialogProps = { account: Account; onClose: () => void }

/** Give a user access to a course or a whole section, for N days or until a date. */
export function GrantAccessDialog({ account, onClose }: GrantAccessDialogProps) {
  const { resources } = useCatalogLookups()
  const grant = useAdminCommand(grantAccess, `Access given to ${account.name}.`)
  const { control, handleSubmit } = useForm<GrantFormValues>({
    resolver: zodResolver(grantSchema),
    defaultValues: GRANT_DEFAULTS,
  })
  const durationType = useWatch({ control, name: 'durationType' })

  const onSubmit = handleSubmit(async (values) => {
    const outcome = await grant.mutateAsync(toGrantInput(account.id, values))
    if (outcome.ok) onClose()
  })

  return (
    <AppDialog
      open
      onClose={onClose}
      title={`Give ${account.name} access`}
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton variant="contained" loading={grant.isPending} onClick={onSubmit}>
            Give access
          </AppButton>
        </>
      }
    >
      <Stack component="form" noValidate onSubmit={onSubmit} spacing={2.5}>
        <FormSelect
          control={control}
          name="resourceId"
          label="Content"
          required
          options={resources.map((r) => ({
            value: r.id,
            label: r.type === 'section' ? `${r.title} (whole section)` : r.title,
          }))}
        />
        <FormSelect
          control={control}
          name="durationType"
          label="Access lasts"
          options={[
            { value: 'days', label: 'A number of days from today' },
            { value: 'fixed', label: 'Until a fixed date' },
          ]}
        />
        {durationType === 'days' ? (
          <FormTextField
            control={control}
            name="days"
            label="Days"
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          />
        ) : (
          <FormTextField
            control={control}
            name="endsOn"
            label="Last day of access"
            type="date"
            slotProps={{ inputLabel: { shrink: true } }}
            helperText="Access ends at 23:59 IST."
          />
        )}
        <FormTextField
          control={control}
          name="label"
          label="Label shown to the user"
          placeholder="Scholarship access"
          helperText="Optional. Appears in their library."
        />
        <AppAlert severity="info">
          If they already have access to this content, it is extended instead (new days are added
          after the current end date).
        </AppAlert>
      </Stack>
    </AppDialog>
  )
}
