import { AppButton, AppCard, AppChip, AppLink, AppText, CardContent, Stack } from '@/components/ui'
import { useAuth } from '@/features/auth'
import type { Account } from '@/features/auth'
import type { Entitlement } from '@/features/library'
import { daysUntil } from '@/lib/date'
import { formatDate, pluralize } from '@/lib/format'

export type ExpiringAccessListProps = {
  items: readonly Entitlement[]
  accounts: readonly Account[]
  now: number
}

/** Access that ends within 7 days: the people support may want to remind or extend. */
export function ExpiringAccessList({ items, accounts, now }: ExpiringAccessListProps) {
  const { can } = useAuth()
  const nameOf = (userId: string) => accounts.find((a) => a.id === userId)?.name ?? 'Unknown user'
  return (
    <AppCard sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction="row"
          sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1.5 }}
        >
          <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
            Access ending this week
          </AppText>
          {can('access.grant') ? (
            <AppButton size="small" to="/admin/renewals">
              Renewals
            </AppButton>
          ) : null}
        </Stack>
        {items.length === 0 ? (
          <AppText color="text.secondary">Nobody’s access ends this week.</AppText>
        ) : (
          <Stack component="ul" spacing={1.5} sx={{ p: 0, m: 0, listStyle: 'none' }}>
            {items.map((e) => (
              <Stack
                component="li"
                key={e.id}
                direction="row"
                spacing={1}
                sx={{ justifyContent: 'space-between', alignItems: 'center' }}
              >
                <Stack sx={{ minWidth: 0 }}>
                  <AppLink to={`/admin/users/${e.userId}`}>{nameOf(e.userId)}</AppLink>
                  <AppText variant="body2" color="text.secondary" noWrap>
                    {e.resource.title} · ends {formatDate(e.expiresAt)}
                  </AppText>
                </Stack>
                <AppChip
                  size="small"
                  color="warning"
                  label={pluralize(Math.max(daysUntil(e.expiresAt, now), 0), 'day')}
                />
              </Stack>
            ))}
          </Stack>
        )}
      </CardContent>
    </AppCard>
  )
}
