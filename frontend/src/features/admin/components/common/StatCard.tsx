import type { ReactNode } from 'react'

import { AppCard, AppLink, AppText, CardContent, Stack } from '@/components/ui'
import { formatCount } from '@/lib/format'

export type StatCardProps = {
  label: string
  /** A count (formatted here) or an already formatted figure such as "₹12,400". */
  value: number | string
  icon?: ReactNode
  /** Small explanation under the number. */
  hint?: ReactNode
  /** Makes the label a link to the list behind the number. */
  to?: string
}

/** One headline number (stat tile): label, value, hint. */
export function StatCard({ label, value, icon, hint, to }: StatCardProps) {
  return (
    <AppCard sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
          {icon ? (
            <Stack aria-hidden sx={{ color: 'text.secondary', display: 'flex', fontSize: 'small' }}>
              {icon}
            </Stack>
          ) : null}
          <AppText variant="body2" color="text.secondary" noWrap sx={{ minWidth: 0 }}>
            {to ? (
              <AppLink to={to} color="inherit" underline="hover">
                {label}
              </AppLink>
            ) : (
              label
            )}
          </AppText>
        </Stack>
        <AppText variant="h5" component="p" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
          {typeof value === 'number' ? formatCount(value) : value}
        </AppText>
        {hint ? (
          <AppText component="div" variant="caption" color="text.secondary">
            {hint}
          </AppText>
        ) : null}
      </CardContent>
    </AppCard>
  )
}
