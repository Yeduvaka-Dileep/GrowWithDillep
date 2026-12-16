import AddIcon from '@mui/icons-material/Add'
import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import { useMemo } from 'react'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, Grid } from '@/components/ui'
import { useAuth, type Permission } from '@/features/auth'
import { entitlementState } from '@/features/library'
import { useDocumentTitle, useNow } from '@/hooks'
import { formatPrice, pluralize } from '@/lib/format'

import { ExpiringAccessList } from '../components/common/ExpiringAccessList'
import { RecentActivity } from '../components/common/RecentActivity'
import { StatCard, type StatCardProps } from '../components/common/StatCard'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { revenueSheets, table } from '../exports'
import { RevenueChart } from '../components/sales/RevenueChart'
import {
  useAccounts,
  useAllEntitlements,
  useAuditLog,
  useDashboardStats,
} from '../hooks/useAdminData'
import { useRevenueReport, type RevenueReport } from '../hooks/useSalesData'

type Stats = NonNullable<ReturnType<typeof useDashboardStats>['data']>
type Tile = StatCardProps & { permission?: Permission }

/** The headline numbers. Each tile is shown only to staff who may open what is behind it. */
function tiles(s: Stats, revenue: RevenueReport | undefined): Tile[] {
  const sales: Tile[] = revenue
    ? [
        {
          label: 'Revenue today',
          value: formatPrice(revenue.summary.todayPaise),
          hint: pluralize(revenue.summary.todayOrders, 'paid order'),
          to: '/admin/revenue',
          permission: 'orders.view',
        },
        {
          label: 'This month',
          value: formatPrice(revenue.summary.monthPaise),
          hint: pluralize(revenue.summary.monthOrders, 'paid order'),
          to: '/admin/revenue',
          permission: 'orders.view',
        },
      ]
    : []
  return [
    ...sales,
    {
      label: 'Customers',
      value: s.customers,
      hint: `With active access · ${s.users} users in all`,
      to: '/admin/users?filter=customers',
      permission: 'users.view',
    },
    {
      label: 'Ending this week',
      value: s.expiringSoon,
      hint: 'Remind them to renew',
      to: '/admin/renewals',
      permission: 'access.grant',
    },
    {
      label: 'Users',
      value: s.users,
      hint: `${s.newUsers} new in 30 days · ${s.staff} staff`,
      to: '/admin/users',
      permission: 'users.view',
    },
    {
      label: 'Restricted',
      value: s.restricted,
      hint: 'Cannot log in',
      to: '/admin/users?filter=restricted',
      permission: 'users.view',
    },
    {
      label: 'Published courses',
      value: s.published,
      hint: `${pluralize(s.drafts, 'draft')} · ${s.disabled} disabled`,
      to: '/admin/courses',
      permission: 'content.view',
    },
    {
      label: 'Active access',
      value: s.activeAccess,
      hint: 'Paid and given, in use now',
    },
  ]
}

const STAT_LABEL: Record<string, string> = {
  users: 'Users',
  customers: 'Customers (active access)',
  newUsers: 'New users, last 30 days',
  restricted: 'Restricted users',
  staff: 'Staff',
  activeAccess: 'Active access',
  expiringSoon: 'Access ending within 7 days',
  published: 'Published courses',
  drafts: 'Draft courses',
  disabled: 'Disabled courses',
}

export function DashboardPage() {
  useDocumentTitle('Dashboard')
  const { user, can } = useAuth()
  const stats = useDashboardStats()
  const report = useRevenueReport()
  const revenue = can('orders.view') ? report.data : undefined
  const entitlements = useAllEntitlements().data
  const accounts = useAccounts().data ?? []
  const audit = useAuditLog().data ?? []
  const now = useNow()
  const expiring = useMemo(
    () =>
      (entitlements ?? [])
        .filter((e) => entitlementState(e, now) === 'expiring')
        .sort((a, b) => Date.parse(a.expiresAt) - Date.parse(b.expiresAt)),
    [entitlements, now],
  )

  return (
    <AdminPage>
      <AdminPageHeader
        title="Dashboard"
        subtitle={`Welcome back${user ? `, ${user.name.split(' ')[0]}` : ''}. Here is how the platform is doing.`}
        actions={
          <>
            {can('content.write') ? (
              <AppButton
                variant="contained"
                size="small"
                startIcon={<AddIcon />}
                to="/admin/courses/new"
              >
                New course
              </AppButton>
            ) : null}
            {can('access.grant') ? (
              <AppButton
                variant="outlined"
                size="small"
                startIcon={<GroupAddOutlinedIcon />}
                to="/admin/bulk"
              >
                Give access
              </AppButton>
            ) : null}
            <ExportExcelButton
              name="dashboard"
              disabled={!stats.data}
              sheets={() => [
                table('Platform', Object.entries(stats.data ?? {}), [
                  ['Figure', ([key]) => STAT_LABEL[key] ?? key],
                  ['Value', ([, value]) => value],
                ]),
                ...(can('orders.view') && report.data ? revenueSheets(report.data) : []),
              ]}
            />
          </>
        }
      />
      <QueryView query={stats} loading={<PageSkeleton variant="grid" count={8} />}>
        {(s) => (
          <Grid container spacing={2}>
            {tiles(s, revenue)
              .filter((t) => !t.permission || can(t.permission))
              .map(({ permission: _permission, ...tile }) => (
                <Grid key={tile.label} size={{ xs: 6, md: 4, lg: 3 }}>
                  <StatCard {...tile} />
                </Grid>
              ))}
            {revenue ? (
              <Grid size={{ xs: 12, lg: 8 }}>
                <RevenueChart data={revenue.daily} title="Revenue, last 30 days" />
              </Grid>
            ) : null}
            <Grid size={{ xs: 12, lg: revenue ? 4 : 6 }}>
              <ExpiringAccessList items={expiring} accounts={accounts} now={now} />
            </Grid>
            {can('admins.manage') ? (
              <Grid size={{ xs: 12, lg: revenue ? 12 : 6 }}>
                <RecentActivity entries={audit.slice(0, 6)} />
              </Grid>
            ) : null}
          </Grid>
        )}
      </QueryView>
    </AdminPage>
  )
}
