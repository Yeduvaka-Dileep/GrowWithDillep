import ClearOutlinedIcon from '@mui/icons-material/ClearOutlined'

import {
  AppButton,
  AppPaper,
  AppSearchField,
  AppSelect,
  AppSwitch,
  AppTabs,
  Box,
  Grid,
  Stack,
} from '@/components/ui'

import type { JobFilters, JobSector, JobSort } from '../types'

export type JobFilterBarProps = {
  search: string
  onSearchChange: (value: string) => void
  filters: JobFilters
  batches: string[]
  qualifications: string[]
  jobTypes: string[]
  workModes: string[]
  categories: string[]
  counts: { all: number; govt: number; private: number }
  isFiltered: boolean
  onChange: (patch: Partial<JobFilters>) => void
  onReset: () => void
}

export function JobFilterBar({
  search,
  onSearchChange,
  filters,
  batches,
  qualifications,
  jobTypes,
  workModes,
  categories,
  counts,
  isFiltered,
  onChange,
  onReset,
}: JobFilterBarProps) {
  return (
    <AppPaper variant="outlined" sx={{ p: { xs: 2, md: 2.5 }, mb: 3 }}>
      <Stack spacing={2}>
        <AppTabs<'' | JobSector>
          value={filters.sector}
          onChange={(sector) => onChange({ sector })}
          tabs={[
            { value: '', label: `All Jobs (${counts.all})` },
            { value: 'govt', label: `Government Jobs (${counts.govt})` },
            { value: 'private', label: `Private Jobs (${counts.private})` },
          ]}
        />

        <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 4 }}>
            <AppSearchField
              fullWidth
              size="small"
              placeholder="Search role, company, SSC, TCS, batch..."
              value={search}
              onChange={onSearchChange}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2 }}>
            <AppSelect<JobSort>
              fullWidth
              size="small"
              label="Sort by"
              value={filters.sort}
              onChange={(sort) => onChange({ sort })}
              options={[
                { value: 'deadline', label: 'Deadline (Closing Soon)' },
                { value: 'latest', label: 'Latest Posted' },
                { value: 'featured', label: 'Featured First' },
              ]}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2 }}>
            <AppSelect
              fullWidth
              size="small"
              label="Batch"
              value={filters.batch}
              onChange={(batch) => onChange({ batch })}
              options={[
                { value: '', label: 'All Batches' },
                ...batches.map((b) => ({ value: b, label: b })),
              ]}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2 }}>
            <AppSelect
              fullWidth
              size="small"
              label="Qualification"
              value={filters.qualification}
              onChange={(qualification) => onChange({ qualification })}
              options={[
                { value: '', label: 'All Qualifications' },
                ...qualifications.map((q) => ({ value: q, label: q })),
              ]}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2 }}>
            <AppSelect
              fullWidth
              size="small"
              label="Category"
              value={filters.category}
              onChange={(category) => onChange({ category })}
              options={[
                { value: '', label: 'All Categories' },
                ...categories.map((c) => ({ value: c, label: c })),
              ]}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2 }}>
            <AppSelect
              fullWidth
              size="small"
              label="Job Type"
              value={filters.jobType}
              onChange={(jobType) => onChange({ jobType })}
              options={[
                { value: '', label: 'All Types' },
                ...jobTypes.map((t) => ({ value: t, label: t })),
              ]}
            />
          </Grid>

          <Grid size={{ xs: 6, sm: 4, md: 2 }}>
            <AppSelect
              fullWidth
              size="small"
              label="Work Mode"
              value={filters.workMode}
              onChange={(workMode) => onChange({ workMode })}
              options={[
                { value: '', label: 'All Modes' },
                ...workModes.map((m) => ({ value: m, label: m })),
              ]}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 8, md: 8 }}>
            <Stack
              direction="row"
              spacing={2}
              sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
            >
              <AppSwitch
                label="Hide closed deadlines"
                checked={filters.hideExpired}
                onChange={(_, checked) => onChange({ hideExpired: checked })}
              />
              <Box>
                {isFiltered ? (
                  <AppButton
                    size="small"
                    variant="text"
                    startIcon={<ClearOutlinedIcon />}
                    onClick={onReset}
                  >
                    Reset filters
                  </AppButton>
                ) : null}
              </Box>
            </Stack>
          </Grid>
        </Grid>
      </Stack>
    </AppPaper>
  )
}
