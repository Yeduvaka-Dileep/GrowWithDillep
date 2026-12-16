import { AppChip, Stack } from '@/components/ui'
import { ROLE_LABEL, type Account } from '@/features/auth'

export type AccountChipsProps = { account: Pick<Account, 'adminRole' | 'status'> }

/** Role and status as text chips (colour is never the only signal). */
export function AccountChips({ account }: AccountChipsProps) {
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
      {account.adminRole ? (
        <AppChip
          size="small"
          color={account.adminRole === 'owner' ? 'primary' : 'secondary'}
          label={ROLE_LABEL[account.adminRole]}
        />
      ) : (
        <AppChip size="small" variant="outlined" label="Learner" />
      )}
      {account.status === 'blocked' ? (
        <AppChip size="small" color="error" label="Restricted" />
      ) : null}
    </Stack>
  )
}
