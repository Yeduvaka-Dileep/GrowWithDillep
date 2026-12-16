import PlayArrowIcon from '@mui/icons-material/PlayArrow'

import { AppButton, AppCard, AppText, CardContent, Grid, Stack } from '@/components/ui'
import { AccessBadge, type Entitlement, type EntitlementState } from '@/features/library'
import { formatDate } from '@/lib/format'

export type ActiveCoursesProps = {
  items: readonly { entitlement: Entitlement; state: EntitlementState; daysLeft: number }[]
}

const hrefFor = (e: Entitlement) =>
  e.resource.type === 'course' ? `/courses/${e.resource.slug}` : '/courses'
const learnFor = (e: Entitlement) =>
  e.resource.type === 'course' ? `/learn/${e.resource.slug}` : '/courses'

/** The learner's current courses with time left and the next step (continue or renew). */
export function ActiveCourses({ items }: ActiveCoursesProps) {
  return (
    <Grid container spacing={2} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {items.map(({ entitlement, state, daysLeft }) => (
        <Grid key={entitlement.id} size={{ xs: 12, sm: 6 }} component="li">
          <AppCard sx={{ height: '100%' }}>
            <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 1 }}>
              <AppText variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
                {entitlement.resource.title}
              </AppText>
              <AppText variant="body2" color="text.secondary">
                Until {formatDate(entitlement.expiresAt)}
              </AppText>
              <AccessBadge
                access={{
                  state: state === 'expiring' ? 'expiring' : 'owned',
                  canView: true,
                  daysLeft,
                  expiresAt: entitlement.expiresAt,
                }}
              />
              <Stack direction="row" spacing={1} sx={{ mt: 'auto', pt: 1 }}>
                <AppButton
                  size="small"
                  variant="contained"
                  startIcon={<PlayArrowIcon />}
                  to={learnFor(entitlement)}
                >
                  Continue
                </AppButton>
                {state === 'expiring' ? (
                  <AppButton size="small" variant="outlined" to={`${hrefFor(entitlement)}#plans`}>
                    Renew
                  </AppButton>
                ) : null}
              </Stack>
            </CardContent>
          </AppCard>
        </Grid>
      ))}
    </Grid>
  )
}
