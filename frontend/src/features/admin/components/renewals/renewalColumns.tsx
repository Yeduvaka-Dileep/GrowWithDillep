import { AppChip, AppLink, AppText, Stack } from '@/components/ui'
import type { AppDataColumn } from '@/components/ui/table'
import type { Account } from '@/features/auth'
import { daysUntil } from '@/lib/date'
import { formatDate, pluralize } from '@/lib/format'

import type { RenewalRow } from '../../hooks/useSalesData'

/** Columns of the renewals table: who, what, when it ends, last reminder. */
export function renewalColumns(
  accounts: ReadonlyMap<string, Account>,
  now: number,
): AppDataColumn<RenewalRow>[] {
  return [
    {
      id: 'user',
      header: 'User',
      primary: true,
      render: (e) => {
        const account = accounts.get(e.userId)
        return (
          <Stack sx={{ minWidth: 0 }}>
            <AppLink to={`/admin/users/${e.userId}`} variant="subtitle2" underline="hover">
              {account?.name ?? 'Deleted user'}
            </AppLink>
            <AppText variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
              {account?.email}
            </AppText>
          </Stack>
        )
      },
    },
    { id: 'content', header: 'Content', render: (e) => e.resource.title },
    {
      id: 'plan',
      header: 'Plan',
      showFrom: 'xl',
      render: (e) => (e.source === 'purchase' ? e.productName : 'Given by staff'),
    },
    {
      id: 'ends',
      header: 'Ends',
      noWrap: true,
      render: (e) => {
        const days = daysUntil(e.expiresAt, now)
        return (
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
            {formatDate(e.expiresAt)}
            <AppChip
              size="small"
              color={days <= 0 ? 'default' : days <= 7 ? 'warning' : 'info'}
              label={days <= 0 ? `${pluralize(-days, 'day')} ago` : `in ${pluralize(days, 'day')}`}
            />
          </Stack>
        )
      },
    },
    {
      id: 'reminded',
      header: 'Last reminder',
      noWrap: true,
      showFrom: 'lg',
      render: (e) => (e.lastRemindedAt ? formatDate(e.lastRemindedAt) : 'Never'),
    },
  ]
}
