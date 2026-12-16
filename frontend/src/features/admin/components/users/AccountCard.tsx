import BlockIcon from '@mui/icons-material/Block'
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined'
import { useState } from 'react'

import {
  AppAlert,
  AppButton,
  AppCard,
  AppText,
  AppTextField,
  CardContent,
  Stack,
} from '@/components/ui'
import { useAuth, type Account } from '@/features/auth'
import { formatDate } from '@/lib/format'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { setUserRestricted } from '../../store/commands/userCommands'
import { ConfirmDialog } from '../common/ConfirmDialog'

export type AccountCardProps = { account: Account }

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
      <AppText variant="body2" color="text.secondary">
        {label}
      </AppText>
      <AppText variant="body2" sx={{ textAlign: 'right', wordBreak: 'break-all' }}>
        {value}
      </AppText>
    </Stack>
  )
}

/** Account details, and restricting (blocking) or unrestricting the account. */
export function AccountCard({ account }: AccountCardProps) {
  const { user, can } = useAuth()
  const restrict = useAdminCommand(setUserRestricted, (_, { restrict: r }) =>
    r ? 'Account restricted.' : 'Restriction lifted.',
  )
  const [isDialogOpen, setDialogOpen] = useState(false)
  const [reason, setReason] = useState('')
  const isBlocked = account.status === 'blocked'
  const canManage = can('users.manage') && user?.id !== account.id

  const submit = async () => {
    const outcome = await restrict.mutateAsync({ userId: account.id, restrict: !isBlocked, reason })
    if (outcome.ok) {
      setDialogOpen(false)
      setReason('')
    }
  }

  return (
    <AppCard>
      <CardContent>
        <AppText variant="h6" component="h2" sx={{ mb: 2 }}>
          Account
        </AppText>
        <Stack spacing={1}>
          <Row label="Email" value={account.email} />
          <Row label="Phone" value={account.phone ?? '—'} />
          <Row label="Joined" value={formatDate(account.createdAt)} />
          <Row
            label="Last active"
            value={account.lastActiveAt ? formatDate(account.lastActiveAt) : '—'}
          />
        </Stack>
        {isBlocked ? (
          <AppAlert severity="error" title="Restricted" sx={{ mt: 2 }}>
            This person cannot log in. Reason: {account.blockedReason ?? 'not given'}
          </AppAlert>
        ) : null}
        {canManage ? (
          <Stack sx={{ mt: 2 }} spacing={1}>
            <AppButton
              variant="outlined"
              color={isBlocked ? 'primary' : 'error'}
              startIcon={isBlocked ? <LockOpenOutlinedIcon /> : <BlockIcon />}
              onClick={() => setDialogOpen(true)}
              disabled={!isBlocked && account.adminRole !== null}
            >
              {isBlocked ? 'Lift restriction' : 'Restrict account'}
            </AppButton>
            {!isBlocked && account.adminRole ? (
              <AppText variant="caption" color="text.secondary">
                Staff accounts cannot be restricted. Remove the staff role in Team first.
              </AppText>
            ) : null}
          </Stack>
        ) : null}
      </CardContent>
      <ConfirmDialog
        open={isDialogOpen}
        title={isBlocked ? `Lift the restriction on ${account.name}?` : `Restrict ${account.name}?`}
        message={
          isBlocked
            ? 'They can log in again and use the access they still have.'
            : 'They will not be able to log in. Their purchases and access dates are kept, so lifting the restriction restores everything.'
        }
        confirmLabel={isBlocked ? 'Lift restriction' : 'Restrict'}
        destructive={!isBlocked}
        loading={restrict.isPending}
        confirmDisabled={!isBlocked && reason.trim().length < 5}
        onClose={() => setDialogOpen(false)}
        onConfirm={submit}
      >
        {isBlocked ? null : (
          <AppTextField
            label="Reason"
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            helperText="Kept in the activity log and shown to staff (at least 5 characters)."
            multiline
            minRows={2}
          />
        )}
      </ConfirmDialog>
    </AppCard>
  )
}
