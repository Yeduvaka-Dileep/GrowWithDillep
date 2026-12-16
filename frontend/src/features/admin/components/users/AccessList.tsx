import { useState } from 'react'

import { AppButton, AppChip, AppText, Stack } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import type { Account } from '@/features/auth'
import { entitlementState, type Entitlement, type EntitlementState } from '@/features/library'
import { useNow } from '@/hooks'
import { formatDate } from '@/lib/format'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { restoreAccess, revokeAccess } from '../../store/commands/userCommands'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { ExtendAccessDialog } from './ExtendAccessDialog'

const STATE_CHIP: Record<
  EntitlementState,
  { label: string; color: 'success' | 'warning' | 'default' | 'error' | 'info' }
> = {
  active: { label: 'Active', color: 'success' },
  expiring: { label: 'Ending soon', color: 'warning' },
  scheduled: { label: 'Starts later', color: 'info' },
  expired: { label: 'Expired', color: 'default' },
  revoked: { label: 'Removed', color: 'error' },
}

export type AccessListProps = {
  entitlements: readonly Entitlement[]
  /** Everyone, to show who granted an access by hand. */
  accounts: readonly Account[]
  canManage: boolean
}

/** A user's access records, newest end date first, with extend / remove / restore. */
export function AccessList({ entitlements, accounts, canManage }: AccessListProps) {
  const now = useNow()
  const [extending, setExtending] = useState<Entitlement | null>(null)
  const [revoking, setRevoking] = useState<Entitlement | null>(null)
  const revoke = useAdminCommand(revokeAccess, 'Access removed.')
  const restore = useAdminCommand(restoreAccess, 'Access restored.')
  const rows = [...entitlements].sort((a, b) => Date.parse(b.expiresAt) - Date.parse(a.expiresAt))

  const source = (e: Entitlement) => {
    if (e.source === 'admin_grant') {
      return `Given by ${accounts.find((a) => a.id === e.grantedBy)?.name ?? 'staff'}`
    }
    return e.source === 'purchase' ? `Purchase${e.orderId ? ` · ${e.orderId}` : ''}` : 'Free'
  }

  const columns: AppDataColumn<Entitlement>[] = [
    {
      id: 'content',
      header: 'Content',
      primary: true,
      render: (e) => (
        <Stack sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">{e.resource.title}</AppText>
          <AppText variant="caption" color="text.secondary">
            {e.productName}
          </AppText>
        </Stack>
      ),
    },
    {
      id: 'state',
      header: 'Status',
      render: (e) => {
        const chip = STATE_CHIP[entitlementState(e, now)]
        return <AppChip size="small" color={chip.color} label={chip.label} />
      },
    },
    {
      id: 'period',
      header: 'Period',
      render: (e) => `${formatDate(e.startsAt)} – ${formatDate(e.expiresAt)}`,
    },
    { id: 'source', header: 'Source', render: source },
  ]

  return (
    <>
      <AppDataTable
        label="Access"
        rows={rows}
        columns={columns}
        getRowId={(e) => e.id}
        actions={
          canManage
            ? (e) =>
                e.status === 'revoked' ? (
                  <AppButton
                    size="small"
                    loading={restore.isPending}
                    onClick={() => void restore.mutateAsync({ entitlementId: e.id })}
                    aria-label={`Restore access to ${e.resource.title}`}
                  >
                    Restore
                  </AppButton>
                ) : (
                  <>
                    <AppButton
                      size="small"
                      onClick={() => setExtending(e)}
                      aria-label={`Extend access to ${e.resource.title}`}
                    >
                      Extend
                    </AppButton>
                    <AppButton
                      size="small"
                      color="error"
                      onClick={() => setRevoking(e)}
                      aria-label={`Remove access to ${e.resource.title}`}
                    >
                      Remove
                    </AppButton>
                  </>
                )
            : undefined
        }
      />
      {extending ? (
        <ExtendAccessDialog entitlement={extending} onClose={() => setExtending(null)} />
      ) : null}
      <ConfirmDialog
        open={revoking !== null}
        title="Remove this access?"
        message={`The content locks immediately for this user. ${revoking?.source === 'purchase' ? 'This does not refund the payment. ' : ''}You can restore it later.`}
        confirmLabel="Remove access"
        destructive
        loading={revoke.isPending}
        onClose={() => setRevoking(null)}
        onConfirm={async () => {
          if (revoking && (await revoke.mutateAsync({ entitlementId: revoking.id })).ok)
            setRevoking(null)
        }}
      />
    </>
  )
}
