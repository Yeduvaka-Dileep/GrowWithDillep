import WorkOffOutlinedIcon from '@mui/icons-material/WorkOffOutlined'
import { useCallback, useMemo } from 'react'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import { AppButton, AppHeading, AppText, Box, Grid, Stack } from '@/components/ui'
import { useDocumentTitle, useNow, usePageMeta, useUrlFilters } from '@/hooks'
import { pluralize } from '@/lib/format'

import { JobCard } from '../components/JobCard'
import { JobFilterBar } from '../components/JobFilterBar'
import { useJobs } from '../hooks/useJobs'
import type { JobFilters, JobSector, JobSort } from '../types'
import { DEFAULT_JOB_FILTERS, filterJobs, uniqueValues } from '../utils'

export function JobsPage() {
  useDocumentTitle('Job Notifications — Govt & Private')
  usePageMeta('Job Notifications — Govt & Private Jobs', {
    description:
      'Latest verified Government and Private job notifications filtered by deadline, batch, qualification, and location.',
    canonicalPath: '/jobs',
  })

  const query = useJobs()
  const now = useNow()

  const parse = useCallback((p: URLSearchParams): JobFilters => {
    const sector = p.get('sector') ?? ''
    const sort = p.get('sort') ?? ''
    return {
      q: p.get('q') ?? '',
      sector: sector === 'govt' || sector === 'private' ? (sector as JobSector) : '',
      sort: sort === 'latest' || sort === 'featured' || sort === 'deadline' ? (sort as JobSort) : 'deadline',
      batch: p.get('batch') ?? '',
      qualification: p.get('qualification') ?? '',
      jobType: p.get('jobType') ?? '',
      workMode: p.get('workMode') ?? '',
      category: p.get('category') ?? '',
      hideExpired: p.get('expired') !== '1',
    }
  }, [])

  const { filters, update, reset, search, setSearch, isFiltered } = useUrlFilters({
    defaults: DEFAULT_JOB_FILTERS,
    parse,
    searchKey: 'q',
  })

  const all = useMemo(() => query.data ?? [], [query.data])
  const batches = useMemo(() => uniqueValues(all, (j) => j.batches), [all])
  const qualifications = useMemo(() => uniqueValues(all, (j) => [j.qualification]), [all])
  const jobTypes = useMemo(() => uniqueValues(all, (j) => [j.jobType]), [all])
  const workModes = useMemo(() => uniqueValues(all, (j) => [j.workMode]), [all])
  const categories = useMemo(() => uniqueValues(all, (j) => [j.category]), [all])

  const counts = useMemo(() => {
    const active = filters.hideExpired ? all.filter((j) => new Date(j.deadlineAt).getTime() >= now) : all
    return {
      all: active.length,
      govt: active.filter((j) => j.sector === 'govt').length,
      private: active.filter((j) => j.sector === 'private').length,
    }
  }, [all, filters.hideExpired, now])

  return (
    <PageContainer>
      <PageHeader
        title="Job Notifications"
        subtitle="Government & Private job alerts — filter by application deadline, latest postings, batch, qualification, and work mode."
      />

      <JobFilterBar
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        batches={batches}
        qualifications={qualifications}
        jobTypes={jobTypes}
        workModes={workModes}
        categories={categories}
        counts={counts}
        isFiltered={isFiltered}
        onChange={update}
        onReset={reset}
      />

      <QueryView query={query} loading={<PageSkeleton variant="grid" count={6} />}>
        {(jobs) => {
          const list = filterJobs(jobs, filters, now)
          if (list.length === 0) {
            return (
              <EmptyState
                icon={<WorkOffOutlinedIcon />}
                title="No matching job notifications"
                description="Try clearing a filter, switching between Government and Private, or showing closed deadlines."
                action={
                  <AppButton variant="outlined" onClick={reset}>
                    Reset filters
                  </AppButton>
                }
              />
            )
          }

          if (filters.sector === '') {
            const govt = list.filter((j) => j.sector === 'govt')
            const priv = list.filter((j) => j.sector === 'private')
            return (
              <Stack spacing={4}>
                <AppText variant="body2" color="text.secondary">
                  Showing {list.length} {pluralize(list.length, 'notification')} ({govt.length} Government · {priv.length} Private)
                </AppText>

                {govt.length > 0 ? (
                  <Box>
                    <Stack
                      direction="row"
                      sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
                    >
                      <AppHeading level={2} look="h5">
                        Government Jobs ({govt.length})
                      </AppHeading>
                      <AppButton size="small" onClick={() => update({ sector: 'govt' })}>
                        Only Govt
                      </AppButton>
                    </Stack>
                    <Grid container spacing={2.5}>
                      {govt.map((job) => (
                        <Grid key={job.id} size={{ xs: 12, md: 6, lg: 4 }}>
                          <JobCard job={job} nowMs={now} />
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                ) : null}

                {priv.length > 0 ? (
                  <Box>
                    <Stack
                      direction="row"
                      sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
                    >
                      <AppHeading level={2} look="h5">
                        Private Jobs ({priv.length})
                      </AppHeading>
                      <AppButton size="small" onClick={() => update({ sector: 'private' })}>
                        Only Private
                      </AppButton>
                    </Stack>
                    <Grid container spacing={2.5}>
                      {priv.map((job) => (
                        <Grid key={job.id} size={{ xs: 12, md: 6, lg: 4 }}>
                          <JobCard job={job} nowMs={now} />
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                ) : null}
              </Stack>
            )
          }

          return (
            <Stack spacing={2}>
              <AppText variant="body2" color="text.secondary">
                {list.length} {pluralize(list.length, 'notification')}
              </AppText>
              <Grid container spacing={2.5}>
                {list.map((job) => (
                  <Grid key={job.id} size={{ xs: 12, md: 6, lg: 4 }}>
                    <JobCard job={job} nowMs={now} />
                  </Grid>
                ))}
              </Grid>
            </Stack>
          )
        }}
      </QueryView>
    </PageContainer>
  )
}
