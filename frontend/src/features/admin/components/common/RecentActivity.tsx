import { AppButton, AppCard, AppText, CardContent, Stack } from '@/components/ui'
import { formatDate } from '@/lib/format'

import type { AuditEntry } from '../../types'

export type RecentActivityProps = { entries: readonly AuditEntry[] }

/** The latest admin actions (who did what). */
export function RecentActivity({ entries }: RecentActivityProps) {
  return (
    <AppCard sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction="row"
          sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}
        >
          <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
            Recent activity
          </AppText>
          <AppButton size="small" to="/admin/activity">
            View all
          </AppButton>
        </Stack>
        {entries.length === 0 ? (
          <AppText color="text.secondary">No admin actions yet.</AppText>
        ) : (
          <Stack component="ul" spacing={1.5} sx={{ p: 0, m: 0, listStyle: 'none' }}>
            {entries.map((entry) => (
              <li key={entry.id}>
                <AppText variant="body2">{entry.summary}</AppText>
                <AppText variant="caption" color="text.secondary">
                  {entry.actorName} · {formatDate(entry.at)}
                </AppText>
              </li>
            ))}
          </Stack>
        )}
      </CardContent>
    </AppCard>
  )
}
