import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, AppSearchField, AppTabs, AppText, Box, Stack } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import { useAuth } from '@/features/auth'
import { useDebounce, useDocumentTitle } from '@/hooks'
import { formatDate, pluralize } from '@/lib/format'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { usersSheet } from '../exports'
import { SelectionBar } from '../components/common/SelectionBar'
import { AccountChips } from '../components/users/AccountChips'
import { useAdminUsers } from '../hooks/useAdminData'
import type { AdminUserRow, UserFilter } from '../types'
import { matchesUserFilter, searchUsers } from '../utils'

const FILTERS: readonly { value: UserFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'customers', label: 'Customers' },
  { value: 'members', label: 'No access' },
  { value: 'staff', label: 'Staff' },
  { value: 'restricted', label: 'Restricted' },
]

const columns: AppDataColumn<AdminUserRow>[] = [
  {
    id: 'name',
    header: 'User',
    primary: true,
    render: (u) => (
      <Stack sx={{ minWidth: 0 }}>
        <AppText variant="subtitle2">{u.name}</AppText>
        <AppText variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
          {u.email}
        </AppText>
      </Stack>
    ),
  },
  { id: 'role', header: 'Role', render: (u) => <AccountChips account={u} /> },
  {
    id: 'access',
    header: 'Active access',
    align: 'right',
    render: (u) => `${u.activeAccess} of ${u.totalAccess}`,
  },
  {
    id: 'joined',
    header: 'Joined',
    noWrap: true,
    showFrom: 'lg',
    render: (u) => formatDate(u.createdAt),
  },
  {
    id: 'seen',
    header: 'Last active',
    noWrap: true,
    render: (u) => (u.lastActiveAt ? formatDate(u.lastActiveAt) : '—'),
  },
]

export function UsersPage() {
  useDocumentTitle('Users & access')
  const navigate = useNavigate()
  const query = useAdminUsers()
  const [params, setParams] = useSearchParams()
  const filter = FILTERS.find((f) => f.value === params.get('filter'))?.value ?? 'all'
  const [q, setQ] = useState(params.get('q') ?? '')
  const debouncedQ = useDebounce(q, 300)
  const { can } = useAuth()
  const [selected, setSelected] = useState<string[]>([])

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value && value !== 'all') next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const all = useMemo(() => query.data ?? [], [query.data])
  const counts = useMemo(
    () =>
      Object.fromEntries(
        FILTERS.map((f) => [f.value, all.filter((r) => matchesUserFilter(r, f.value)).length]),
      ),
    [all],
  )
  const rows = useMemo(
    () =>
      searchUsers(all, debouncedQ)
        .filter((r) => matchesUserFilter(r, filter))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [all, debouncedQ, filter],
  )

  return (
    <AdminPage>
      <AdminPageHeader
        title="Users & access"
        subtitle={`${pluralize(all.length, 'registered user')}. Open a user to give or remove access, or tick several for bulk actions.`}
        actions={
          <>
            <ExportExcelButton name="users" sheets={() => [usersSheet(rows)]} />
            {can('access.grant') ? (
              <AppButton
                variant="outlined"
                size="small"
                startIcon={<GroupAddOutlinedIcon />}
                to="/admin/bulk"
              >
                Bulk access
              </AppButton>
            ) : null}
          </>
        }
      />
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <AppTabs<UserFilter>
          aria-label="User filter"
          value={filter}
          onChange={(value) => setParam('filter', value)}
          tabs={FILTERS.map((f) => ({
            value: f.value,
            label: `${f.label} (${counts[f.value] ?? 0})`,
          }))}
        />
      </Box>
      <AppSearchField
        value={q}
        onChange={(value) => {
          setQ(value)
          setParam('q', value.trim())
        }}
        size="small"
        label="Search by name, email or phone"
        sx={{ width: { xs: '100%', sm: '24rem' }, mb: 2 }}
      />
      {can('access.grant') ? (
        <SelectionBar
          count={selected.length}
          noun={['user', 'users']}
          onClear={() => setSelected([])}
        >
          <AppButton
            size="small"
            variant="contained"
            startIcon={<GroupAddOutlinedIcon />}
            to={`/admin/bulk?users=${selected.join(',')}`}
          >
            Bulk actions…
          </AppButton>
        </SelectionBar>
      ) : null}
      <QueryView query={query} loading={<PageSkeleton variant="list" />}>
        {() =>
          rows.length === 0 ? (
            <EmptyState
              icon={<PeopleAltOutlinedIcon fontSize="inherit" />}
              title="No users match"
              description="Try another search or filter."
            />
          ) : (
            <AppDataTable
              label="Users"
              rows={rows}
              columns={columns}
              getRowId={(u) => u.id}
              onRowClick={(u) => navigate(`/admin/users/${u.id}`)}
              getRowLabel={(u) => u.name}
              selection={
                can('access.grant')
                  ? {
                      selectedIds: selected,
                      onChange: setSelected,
                      // Staff accounts are not changed in bulk.
                      isSelectable: (id) => !all.find((u) => u.id === id)?.adminRole,
                    }
                  : undefined
              }
            />
          )
        }
      </QueryView>
    </AdminPage>
  )
}
