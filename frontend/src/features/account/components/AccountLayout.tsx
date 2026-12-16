import { Outlet } from 'react-router'

import { PageContainer } from '@/components/layout'
import { Grid } from '@/components/ui'

import { AccountNav } from './AccountNav'

/** Frame for the learner's account pages: navigation + the page. */
export function AccountLayout() {
  return (
    <PageContainer>
      <Grid container spacing={{ xs: 2, md: 4 }}>
        <Grid size={{ xs: 12, md: 3 }}>
          <AccountNav />
        </Grid>
        <Grid size={{ xs: 12, md: 9 }} sx={{ minWidth: 0 }}>
          <Outlet />
        </Grid>
      </Grid>
    </PageContainer>
  )
}
