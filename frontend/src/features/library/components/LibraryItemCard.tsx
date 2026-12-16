import AllInclusiveIcon from '@mui/icons-material/AllInclusive'
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined'

import { CoverImage } from '@/components/media'
import {
  AppButton,
  AppCard,
  AppLinearProgress,
  AppText,
  CardActions,
  CardContent,
  Stack,
} from '@/components/ui'
import { formatDate } from '@/lib/format'
import { DAY_MS } from '@/lib/date'

import type { Entitlement, EntitlementState } from '../types'
import { learnHref, resourceHref } from '../utils'
import { AccessBadge } from './AccessBadge'

export type LibraryItemCardProps = {
  entitlement: Entitlement
  state: EntitlementState
  now: number
}

const SOURCE_LABEL: Record<Entitlement['source'], string> = {
  purchase: 'Purchased',
  admin_grant: 'Granted by admin',
  free: 'Free enrolment',
}

/** One item in My Library: what it is, until when, and the next action (continue or renew). */
export function LibraryItemCard({ entitlement, state, now }: LibraryItemCardProps) {
  const { resource, startsAt, expiresAt } = entitlement
  const href = resourceHref(resource)
  const canView = state === 'active' || state === 'expiring'
  const daysLeft = Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / DAY_MS))
  const total = Math.max(1, Date.parse(expiresAt) - Date.parse(startsAt))
  const usedPercent = Math.min(100, Math.max(0, ((now - Date.parse(startsAt)) / total) * 100))

  return (
    <AppCard sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CoverImage
        seed={resource.id}
        placeholder={
          resource.type === 'section' ? (
            <AllInclusiveIcon fontSize="inherit" />
          ) : (
            <SchoolOutlinedIcon fontSize="inherit" />
          )
        }
        sx={
          state === 'expired' || state === 'revoked'
            ? { filter: 'grayscale(1)', opacity: 0.7 }
            : undefined
        }
      />
      <CardContent sx={{ flexGrow: 1 }}>
        <Stack spacing={1}>
          <StateBadge state={state} expiresAt={expiresAt} daysLeft={daysLeft} />
          <AppText variant="h6" component="h3">
            {resource.title}
          </AppText>
          <AppText variant="body2" color="text.secondary">
            {entitlement.productName} · {SOURCE_LABEL[entitlement.source]}
          </AppText>
          {canView ? (
            <Stack spacing={0.5} sx={{ pt: 1 }}>
              <AppLinearProgress
                variant="determinate"
                value={usedPercent}
                color={state === 'expiring' ? 'warning' : 'primary'}
                aria-label="Access period used"
              />
              <AppText variant="caption" color="text.secondary">
                Access until {formatDate(expiresAt)}
              </AppText>
            </Stack>
          ) : (
            <AppText variant="caption" color="text.secondary">
              {state === 'revoked'
                ? 'Access was removed by the admin. Contact support if this looks wrong.'
                : state === 'scheduled'
                  ? `Starts on ${formatDate(startsAt)}`
                  : `Ended on ${formatDate(expiresAt)}`}
            </AppText>
          )}
        </Stack>
      </CardContent>
      <CardActions sx={{ px: 2, pb: 2, gap: 1, flexWrap: 'wrap' }}>
        {canView ? (
          <AppButton variant="contained" to={learnHref(resource)}>
            Continue
          </AppButton>
        ) : null}
        {state === 'expiring' || state === 'expired' ? (
          <AppButton variant={canView ? 'outlined' : 'contained'} to={`${href}#plans`}>
            Renew
          </AppButton>
        ) : null}
      </CardActions>
    </AppCard>
  )
}

function StateBadge({
  state,
  expiresAt,
  daysLeft,
}: {
  state: EntitlementState
  expiresAt: string
  daysLeft: number
}) {
  if (state === 'revoked') return <AccessBadge access={{ state: 'locked', canView: false }} />
  if (state === 'scheduled') return null
  const accessState = state === 'active' ? 'owned' : state
  return (
    <AccessBadge
      access={{ state: accessState, canView: state !== 'expired', expiresAt, daysLeft }}
    />
  )
}
