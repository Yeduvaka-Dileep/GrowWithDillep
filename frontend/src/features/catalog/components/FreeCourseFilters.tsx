import { AppButton, AppChoiceChips, AppSearchField, AppSelect, Grid, Stack } from '@/components/ui'

import type {
  Category,
  FreeCourseFilters as Filters,
  FreeCourseSort,
  LessonKind,
  Level,
} from '../types'
import { FREE_SORT_LABEL, LESSON_KIND_LABEL, LEVEL_LABEL } from '../utils'

export type FreeCourseFiltersProps = {
  search: string
  onSearchChange: (value: string) => void
  filters: Filters
  categories: readonly Category[]
  isFiltered: boolean
  onChange: (patch: Partial<Filters>) => void
  onReset: () => void
}

const FORMATS = Object.keys(LESSON_KIND_LABEL) as LessonKind[]

/** Search, category, level, resource type (chips) and sort for the Free resources page. */
export function FreeCourseFilters({
  search,
  onSearchChange,
  filters,
  categories,
  isFiltered,
  onChange,
  onReset,
}: FreeCourseFiltersProps) {
  return (
    <Stack spacing={2} sx={{ mb: 3 }} role="search" aria-label="Filter free resources">
      <Grid container spacing={2} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <AppSearchField
            fullWidth
            label="Search free resources"
            placeholder="Course, topic or resource"
            value={search}
            onChange={onSearchChange}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 2.5 }}>
          <AppSelect
            size="small"
            label="Category"
            value={filters.category}
            onChange={(category) => onChange({ category })}
            options={[
              { value: '', label: 'All categories' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2 }}>
          <AppSelect<Level | ''>
            size="small"
            label="Level"
            value={filters.level}
            onChange={(level) => onChange({ level })}
            options={[
              { value: '', label: 'All levels' },
              ...(Object.keys(LEVEL_LABEL) as Level[]).map((l) => ({
                value: l,
                label: LEVEL_LABEL[l],
              })),
            ]}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
          <AppSelect<FreeCourseSort>
            size="small"
            label="Sort by"
            value={filters.sort}
            onChange={(sort) => onChange({ sort })}
            options={(Object.keys(FREE_SORT_LABEL) as FreeCourseSort[]).map((s) => ({
              value: s,
              label: FREE_SORT_LABEL[s],
            }))}
          />
        </Grid>
      </Grid>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <AppChoiceChips
          aria-label="Resource type"
          single
          options={FORMATS.map((f) => ({ value: f, label: LESSON_KIND_LABEL[f] }))}
          value={filters.format ? [filters.format] : []}
          onChange={(next) => onChange({ format: (next[0] ?? '') as LessonKind | '' })}
        />
        {isFiltered ? (
          <AppButton size="small" onClick={onReset}>
            Clear filters
          </AppButton>
        ) : null}
      </Stack>
    </Stack>
  )
}
