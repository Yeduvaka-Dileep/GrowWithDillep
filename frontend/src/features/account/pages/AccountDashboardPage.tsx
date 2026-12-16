import { useMemo } from 'react'

import { PageHeader, PageSection } from '@/components/layout'
import { AppAlert, AppButton, AppLink, AppPaper, AppText, Grid, Stack } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { CourseGrid, useCategories, useRecommendedCourses } from '@/features/catalog'
import { entitlementState, useMyEntitlements } from '@/features/library'
import { useDocumentTitle, useNow } from '@/hooks'
import { daysUntil } from '@/lib/date'

import { ActiveCourses } from '../components/ActiveCourses'
import { OrderCard } from '../components/OrderCard'
import { ProfilePrompt } from '../components/ProfilePrompt'
import { useMyOrders } from '../hooks/useMyOrders'

/** `/account`: the learner's home — what to continue, what ends soon, what suits their goal. */
export function AccountDashboardPage() {
  useDocumentTitle('My dashboard')
  const { user } = useAuth()
  const now = useNow()
  const entitlements = useMyEntitlements().data
  const orders = useMyOrders().data ?? []
  const recommended = useRecommendedCourses(3)
  const categories = useCategories().data ?? []

  const active = useMemo(
    () =>
      (entitlements ?? [])
        .map((entitlement) => ({
          entitlement,
          state: entitlementState(entitlement, now),
          daysLeft: daysUntil(entitlement.expiresAt, now),
        }))
        .filter((i) => i.state === 'active' || i.state === 'expiring')
        .sort((a, b) => a.daysLeft - b.daysLeft),
    [entitlements, now],
  )
  const expiring = active.filter((i) => i.state === 'expiring')
  const goalNames = recommended.interests
    .map((id) => categories.find((c) => c.id === id)?.name)
    .filter(Boolean)
    .join(', ')
  if (!user) return null

  return (
    <Stack spacing={3}>
      <PageHeader
        title={`Hi, ${user.name.split(' ')[0]}`}
        subtitle={
          user.profile.targetExam
            ? `Preparing for ${user.profile.targetExam}. Keep going!`
            : 'Here is what is next for you.'
        }
        actions={
          <AppButton variant="outlined" to="/courses">
            Browse courses
          </AppButton>
        }
      />
      <ProfilePrompt user={user} />
      {expiring.map(({ entitlement, daysLeft }) => (
        <AppAlert key={entitlement.id} severity="warning">
          <strong>{entitlement.resource.title}</strong> ends in {daysLeft} day
          {daysLeft === 1 ? '' : 's'}.{' '}
          <AppLink
            to={
              entitlement.resource.type === 'course'
                ? `/courses/${entitlement.resource.slug}#plans`
                : '/courses'
            }
          >
            Renew now
          </AppLink>{' '}
          — no days are lost.
        </AppAlert>
      ))}
      <Grid container spacing={2}>
        {[
          { label: 'Active courses', value: String(active.length), to: '/library' },
          { label: 'Ending this week', value: String(expiring.length), to: '/library' },
        ].map((tile) => (
          <Grid key={tile.label} size={{ xs: 12, sm: 6 }}>
            <AppPaper variant="outlined" sx={{ p: 2 }}>
              <AppText variant="body2" color="text.secondary">
                <AppLink to={tile.to} color="inherit">
                  {tile.label}
                </AppLink>
              </AppText>
              <AppText variant="h5" component="p" sx={{ fontWeight: 800 }}>
                {tile.value}
              </AppText>
            </AppPaper>
          </Grid>
        ))}
      </Grid>
      {active.length > 0 ? (
        <PageSection id="continue" title="Continue learning">
          <ActiveCourses items={active} />
        </PageSection>
      ) : null}
      {(recommended.data ?? []).length > 0 ? (
        <PageSection
          id="recommended"
          title={goalNames ? `Picked for your goal` : 'Popular with learners'}
          subtitle={goalNames ? `Based on: ${goalNames}` : undefined}
        >
          <CourseGrid courses={recommended.data ?? []} />
        </PageSection>
      ) : null}
      {orders[0] ? (
        <PageSection id="last-order" title="Latest order">
          <OrderCard order={orders[0]} />
        </PageSection>
      ) : null}
    </Stack>
  )
}
