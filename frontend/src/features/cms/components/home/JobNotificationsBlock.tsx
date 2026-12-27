import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined'
import { useMemo, useState } from 'react'

import { AppButton, AppSelect, AppTabs, Grid, Stack } from '@/components/ui'
import { DEFAULT_JOB_FILTERS, JobCard, filterJobs, useJobs, type JobSector, type JobSort } from '@/features/jobs'
import { useNow } from '@/hooks'

import type { JobNotificationsSection } from '../../types'
import { SectionShell } from './SectionShell'

export function JobNotificationsBlock({ section }: { section: JobNotificationsSection }) {
  const { data: jobs = [] } = useJobs()
  const now = useNow()
  const [sector, setSector] = useState<'' | JobSector>('')
  const [sort, setSort] = useState<JobSort>('deadline')
  const [batch, setBatch] = useState('')

  const batches = useMemo(() => {
    const set = new Set<string>()
    for (const j of jobs) for (const b of j.batches) set.add(b)
    return Array.from(set).sort()
  }, [jobs])

  const filtered = useMemo(
    () =>
      filterJobs(
        jobs,
        { ...DEFAULT_JOB_FILTERS, sector, sort, batch, hideExpired: true },
        now,
      ).slice(0, section.limit || 6),
    [jobs, sector, sort, batch, now, section.limit],
  )

  const active = useMemo(
    () => jobs.filter((j) => new Date(j.deadlineAt).getTime() >= now),
    [jobs, now],
  )

  if (jobs.length === 0) return null

  return (
    <SectionShell
      id={section.id}
      title={section.heading}
      subtitle={section.subheading}
      action={
        <AppButton variant="outlined" to="/jobs" endIcon={<ArrowForwardOutlinedIcon />}>
          All Job Notifications
        </AppButton>
      }
    >
      <Stack spacing={2.5}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <AppTabs<'' | JobSector>
            value={sector}
            onChange={setSector}
            tabs={[
              { value: '', label: `All (${active.length})` },
              { value: 'govt', label: `Government (${active.filter((j) => j.sector === 'govt').length})` },
              { value: 'private', label: `Private (${active.filter((j) => j.sector === 'private').length})` },
            ]}
          />
          <Stack direction="row" spacing={1.25} sx={{ flexWrap: 'wrap' }}>
            <AppSelect<JobSort>
              size="small"
              label="Sort"
              value={sort}
              onChange={setSort}
              sx={{ minWidth: 165 }}
              options={[
                { value: 'deadline', label: 'Deadline (Closing Soon)' },
                { value: 'latest', label: 'Latest Posted' },
                { value: 'featured', label: 'Featured' },
              ]}
            />
            <AppSelect
              size="small"
              label="Batch"
              value={batch}
              onChange={setBatch}
              sx={{ minWidth: 135 }}
              options={[
                { value: '', label: 'All Batches' },
                ...batches.map((b) => ({ value: b, label: b })),
              ]}
            />
          </Stack>
        </Stack>

        <Grid container spacing={2.5}>
          {filtered.map((job) => (
            <Grid key={job.id} size={{ xs: 12, md: 6, lg: 4 }}>
              <JobCard job={job} nowMs={now} />
            </Grid>
          ))}
        </Grid>
      </Stack>
    </SectionShell>
  )
}
