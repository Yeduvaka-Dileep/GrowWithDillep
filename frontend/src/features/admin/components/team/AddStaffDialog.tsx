import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { AppAlert, AppButton, AppDialog, Stack } from '@/components/ui'
import { FormSelect } from '@/components/ui/form'
import { ROLE_DESCRIPTION, ROLE_LABEL, type Account, type AdminRole } from '@/features/auth'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { ASSIGNABLE_ROLES } from '../../rules'
import { changeStaffRole } from '../../store/commands/userCommands'

const schema = z.object({
  userId: z.string().min(1, 'Choose a person'),
  role: z.enum(['co_admin', 'editor', 'support', 'finance']),
})

type Values = z.infer<typeof schema>

export type AddStaffDialogProps = {
  /** Active accounts without a staff role. */
  candidates: readonly Account[]
  onClose: () => void
}

/** Make an existing user a co-admin (or another staff role). */
export function AddStaffDialog({ candidates, onClose }: AddStaffDialogProps) {
  const change = useAdminCommand(
    changeStaffRole,
    (_, { role }) => `Added as ${role ? ROLE_LABEL[role] : 'staff'}.`,
  )
  const { control, handleSubmit } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { userId: '', role: 'co_admin' },
  })
  const role = useWatch({ control, name: 'role' }) as AdminRole

  const onSubmit = handleSubmit(async (values) => {
    if ((await change.mutateAsync(values)).ok) onClose()
  })

  return (
    <AppDialog
      open
      onClose={onClose}
      title="Add a co-admin"
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton variant="contained" loading={change.isPending} onClick={onSubmit}>
            Add to team
          </AppButton>
        </>
      }
    >
      <Stack component="form" noValidate onSubmit={onSubmit} spacing={2.5}>
        <FormSelect
          control={control}
          name="userId"
          label="Person"
          required
          helperText="They must already have an account (ask them to sign up first)."
          options={candidates.map((a) => ({ value: a.id, label: `${a.name} — ${a.email}` }))}
        />
        <FormSelect
          control={control}
          name="role"
          label="Role"
          helperText={ROLE_DESCRIPTION[role]}
          options={ASSIGNABLE_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
        />
        <AppAlert severity="info">
          Co-admins can never change or remove the admin (owner), and cannot add other co-admins.
          You can change their role or remove them at any time.
        </AppAlert>
      </Stack>
    </AppDialog>
  )
}
