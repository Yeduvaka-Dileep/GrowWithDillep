import PersonAddAltOutlinedIcon from '@mui/icons-material/PersonAddAltOutlined'
import PersonRemoveOutlinedIcon from '@mui/icons-material/PersonRemoveOutlined'
import { useMemo, useState } from 'react'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { AppAlert, AppButton, AppChip, AppSelect, AppText, Stack } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import {
  ROLE_DESCRIPTION,
  ROLE_LABEL,
  useAuth,
  type Account,
  type AdminRole,
} from '@/features/auth'
import { useDocumentTitle } from '@/hooks'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { AddStaffDialog } from '../components/team/AddStaffDialog'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { useAccounts } from '../hooks/useAdminData'
import { ASSIGNABLE_ROLES } from '../rules'
import { changeStaffRole } from '../store/commands/userCommands'

const ROLE_OPTIONS = ASSIGNABLE_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))

export function TeamPage() {
  useDocumentTitle('Team')
  const { user } = useAuth()
  const query = useAccounts()
  const change = useAdminCommand(changeStaffRole, (_, { role }) =>
    role ? `Role changed to ${ROLE_LABEL[role]}.` : 'Removed from the team.',
  )
  const [isAdding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<Account | null>(null)

  const accounts = useMemo(() => query.data ?? [], [query.data])
  const staff = useMemo(
    () =>
      accounts
        .filter((a) => a.adminRole)
        .sort((a, b) =>
          a.adminRole === 'owner' ? -1 : b.adminRole === 'owner' ? 1 : a.name.localeCompare(b.name),
        ),
    [accounts],
  )
  const candidates = useMemo(
    () => accounts.filter((a) => !a.adminRole && a.status === 'active'),
    [accounts],
  )
  const isSelf = (a: Account) => a.id === user?.id

  const columns: AppDataColumn<Account>[] = [
    {
      id: 'name',
      header: 'Person',
      primary: true,
      render: (a) => (
        <Stack sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">
            {a.name}
            {isSelf(a) ? ' (you)' : ''}
          </AppText>
          <AppText variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
            {a.email}
          </AppText>
        </Stack>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      render: (a) =>
        a.adminRole === 'owner' || isSelf(a) || !a.adminRole ? (
          <AppChip
            size="small"
            color={a.adminRole === 'owner' ? 'primary' : 'secondary'}
            label={a.adminRole ? ROLE_LABEL[a.adminRole] : ''}
          />
        ) : (
          <AppSelect<AdminRole>
            size="small"
            label="Role"
            value={a.adminRole}
            options={ROLE_OPTIONS}
            disabled={change.isPending}
            onChange={(role) => void change.mutateAsync({ userId: a.id, role })}
            sx={{ minWidth: 180 }}
            slotProps={{ htmlInput: { 'aria-label': `Role of ${a.name}` } }}
          />
        ),
    },
    { id: 'can', header: 'Can', render: (a) => (a.adminRole ? ROLE_DESCRIPTION[a.adminRole] : '') },
  ]

  return (
    <AdminPage>
      <AdminPageHeader
        title="Team"
        subtitle="The admin (owner) and co-admins. Only owners can add, change or remove co-admins."
        actions={
          <AppButton
            variant="contained"
            startIcon={<PersonAddAltOutlinedIcon />}
            onClick={() => setAdding(true)}
          >
            Add co-admin
          </AppButton>
        }
      />
      <AppAlert severity="info" sx={{ mb: 3 }}>
        Co-admins can give users access to content. They cannot remove or change the admin, add
        other co-admins, or restrict accounts.
      </AppAlert>
      <QueryView query={query} loading={<PageSkeleton variant="list" />}>
        {() => (
          <AppDataTable
            label="Team members"
            rows={staff}
            columns={columns}
            getRowId={(a) => a.id}
            actions={(a) =>
              a.adminRole === 'owner' || isSelf(a) ? null : (
                <AppButton
                  size="small"
                  color="error"
                  startIcon={<PersonRemoveOutlinedIcon />}
                  onClick={() => setRemoving(a)}
                  aria-label={`Remove ${a.name} from the team`}
                >
                  Remove
                </AppButton>
              )
            }
          />
        )}
      </QueryView>
      {isAdding ? (
        <AddStaffDialog candidates={candidates} onClose={() => setAdding(false)} />
      ) : null}
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? ''} from the team?`}
        message="They lose access to the admin panel immediately and become a normal user. Their own purchases are not affected."
        confirmLabel="Remove from team"
        destructive
        loading={change.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing && (await change.mutateAsync({ userId: removing.id, role: null })).ok)
            setRemoving(null)
        }}
      />
    </AdminPage>
  )
}
