import TimerOffOutlinedIcon from '@mui/icons-material/TimerOffOutlined'
import VideoLibraryOutlinedIcon from '@mui/icons-material/VideoLibraryOutlined'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import { AppAlert, AppButton, AppLink, AppTabs, Box, Grid } from '@/components/ui'
import { useDocumentTitle, useNow } from '@/hooks'
import { pluralize } from '@/lib/format'

import { LibraryItemCard } from '../components/LibraryItemCard'
import { useMyEntitlements } from '../hooks/useAccess'
import type { Entitlement, EntitlementState } from '../types'
import { entitlementState, resourceHref } from '../utils'

type Tab = 'active' | 'expired'

type Item = { entitlement: Entitlement; state: EntitlementState }

const ACTIVE_STATES: EntitlementState[] = ['active', 'expiring', 'scheduled']

export function MyLibraryPage() {
  useDocumentTitle('My Library')
  const query = useMyEntitlements()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'expired' ? 'expired' : 'active'

  const groups = useMemo(() => {
    const items: Item[] = (query.data ?? []).map((entitlement) => ({
      entitlement,
      state: entitlementState(entitlement, now),
    }))
    // Soonest expiry first for active items (what needs attention); most recent first for expired.
    const byExpiry = (a: Item, b: Item) =>
      Date.parse(a.entitlement.expiresAt) - Date.parse(b.entitlement.expiresAt)
    return {
      active: items.filter((i) => ACTIVE_STATES.includes(i.state)).sort(byExpiry),
      expired: items.filter((i) => !ACTIVE_STATES.includes(i.state)).sort((a, b) => byExpiry(b, a)),
    }
  }, [query.data, now])

  const expiring = groups.active.filter((i) => i.state === 'expiring')
  const visible = groups[tab]

  return (
    <PageContainer>
      <PageHeader
        title="My Library"
        subtitle="Everything you have access to, and how long it lasts."
        actions={
          <>
            <AppButton variant="outlined" to="/downloads">
              My downloads
            </AppButton>
            <AppButton variant="outlined" to="/courses">
              Browse courses
            </AppButton>
          </>
        }
      />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="grid" count={3} />}
        isEmpty={(data) => data.length === 0}
        empty={
          <EmptyState
            icon={<VideoLibraryOutlinedIcon fontSize="inherit" />}
            title="Your library is empty"
            description="Courses you buy, or that the admin gives you access to, appear here."
            action={
              <AppButton variant="contained" to="/courses">
                Browse courses
              </AppButton>
            }
          />
        }
      >
        {() => (
          <>
            {expiring.map(({ entitlement }) => (
              <AppAlert key={entitlement.id} severity="warning" sx={{ mb: 2 }}>
                Your access to <strong>{entitlement.resource.title}</strong> ends soon.{' '}
                <AppLink to={`${resourceHref(entitlement.resource)}#plans`}>Renew now</AppLink>: the
                new period is added to the end of your current one, so you lose no days.
              </AppAlert>
            ))}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
              <AppTabs<Tab>
                aria-label="Library filter"
                value={tab}
                onChange={(next) =>
                  setParams(next === 'active' ? {} : { tab: next }, { replace: true })
                }
                tabs={[
                  { value: 'active', label: `Active (${groups.active.length})` },
                  { value: 'expired', label: `Expired (${groups.expired.length})` },
                ]}
              />
            </Box>
            {visible.length === 0 ? (
              <EmptyState
                icon={<TimerOffOutlinedIcon fontSize="inherit" />}
                title={tab === 'active' ? 'No active access' : 'Nothing has expired'}
                description={
                  tab === 'active'
                    ? `You have ${pluralize(groups.expired.length, 'expired item')}. Renew to continue learning.`
                    : 'Courses whose access period has ended will appear here.'
                }
              />
            ) : (
              <Grid container spacing={3}>
                {visible.map(({ entitlement, state }) => (
                  <Grid key={entitlement.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <LibraryItemCard entitlement={entitlement} state={state} now={now} />
                  </Grid>
                ))}
              </Grid>
            )}
          </>
        )}
      </QueryView>
    </PageContainer>
  )
}
