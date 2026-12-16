import { AppButton, AppSearchField, AppSelect, Grid } from '@/components/ui'

import type { Category, CourseFilters as Filters, CourseSort, Level } from '../types'
import { DEFAULT_FILTERS, LEVEL_LABEL } from '../utils'

export type CourseFiltersProps = {
  /** Text shown in the search box (updates instantly; the URL is updated debounced). */
  search: string
  onSearchChange: (value: string) => void
  filters: Filters
  categories: readonly Category[]
  onChange: (patch: Partial<Filters>) => void
  onReset: () => void
}

const SORT_OPTIONS: { value: CourseSort; label: string }[] = [
  { value: 'recommended', label: 'Recommended for you' },
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'price_low', label: 'Price: low to high' },
  { value: 'price_high', label: 'Price: high to low' },
]

export function CourseFilters({
  search,
  onSearchChange,
  filters,
  categories,
  onChange,
  onReset,
}: CourseFiltersProps) {
  const isFiltered =
    search !== '' ||
    filters.category !== DEFAULT_FILTERS.category ||
    filters.level !== DEFAULT_FILTERS.level ||
    filters.sort !== DEFAULT_FILTERS.sort

  return (
    <Grid container spacing={2} sx={{ mb: 3, alignItems: 'center' }} role="search">
      <Grid size={{ xs: 12, md: 4 }}>
        <AppSearchField fullWidth label="Search courses" value={search} onChange={onSearchChange} />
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
            ...(Object.keys(LEVEL_LABEL) as Level[]).map((level) => ({
              value: level,
              label: LEVEL_LABEL[level],
            })),
          ]}
        />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2.5 }}>
        <AppSelect<CourseSort>
          size="small"
          label="Sort by"
          value={filters.sort}
          onChange={(sort) => onChange({ sort })}
          options={SORT_OPTIONS}
        />
      </Grid>
      <Grid
        size={{ xs: 12, md: 1 }}
        sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}
      >
        {isFiltered ? (
          <AppButton size="small" onClick={onReset}>
            Clear
          </AppButton>
        ) : null}
      </Grid>
    </Grid>
  )
}
