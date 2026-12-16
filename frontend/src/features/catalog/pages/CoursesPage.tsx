import SearchOffIcon from '@mui/icons-material/SearchOff'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import { AppButton, AppText } from '@/components/ui'
import { useDebounce, useDocumentTitle } from '@/hooks'
import { pluralize } from '@/lib/format'

import { CourseFilters } from '../components/CourseFilters'
import { CourseGrid } from '../components/CourseGrid'
import { useCategories, useCourses } from '../hooks/useCatalog'
import type { CourseFilters as Filters, CourseSort, Level } from '../types'
import { DEFAULT_FILTERS, LEVEL_LABEL } from '../utils'

const SORTS: CourseSort[] = [
  'recommended',
  'popular',
  'newest',
  'rating',
  'price_low',
  'price_high',
]

/** Reads filters from the URL, ignoring unknown values (links can be edited by hand). */
function parseFilters(params: URLSearchParams): Filters {
  const level = params.get('level') ?? ''
  const sort = params.get('sort') ?? ''
  return {
    q: params.get('q') ?? '',
    category: params.get('category') ?? '',
    level: level in LEVEL_LABEL ? (level as Level) : '',
    sort: SORTS.includes(sort as CourseSort) ? (sort as CourseSort) : DEFAULT_FILTERS.sort,
  }
}

export function CoursesPage() {
  useDocumentTitle('Courses')
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => parseFilters(params), [params])
  const categories = useCategories().data ?? []

  // The search box updates instantly; the URL (and the results) follow after typing pauses.
  const [search, setSearch] = useState(filters.q)
  const debouncedSearch = useDebounce(search, 300)

  const update = (patch: Partial<Filters>) => {
    const next = { ...filters, ...patch }
    const entries = Object.entries(next).filter(
      ([key, value]) => value !== '' && value !== DEFAULT_FILTERS[key as keyof Filters],
    )
    setParams(Object.fromEntries(entries), { replace: true })
  }

  useEffect(() => {
    if (debouncedSearch !== filters.q) update({ q: debouncedSearch })
    // Only react to the debounced text; `update` reads the latest filters itself.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const query = useCourses(filters)

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Paid courses"
        title="Courses"
        subtitle="Complete courses with videos, notes and tests. Choose a plan and learn in your account for the period you pick."
        actions={
          <AppButton variant="outlined" to="/free-resources">
            Browse free resources
          </AppButton>
        }
      />
      <CourseFilters
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        categories={categories}
        onChange={update}
        onReset={() => {
          setSearch('')
          setParams({}, { replace: true })
        }}
      />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="grid" />}
        isEmpty={(courses) => courses.length === 0}
        empty={
          <EmptyState
            icon={<SearchOffIcon fontSize="inherit" />}
            title="No courses match your filters"
            description="Try a different search or clear the filters."
            action={
              <AppButton
                variant="outlined"
                onClick={() => {
                  setSearch('')
                  setParams({}, { replace: true })
                }}
              >
                Clear filters
              </AppButton>
            }
          />
        }
      >
        {(courses) => (
          <>
            <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }} role="status">
              {pluralize(courses.length, 'course')}
            </AppText>
            <CourseGrid courses={courses} headingLevel="h2" />
          </>
        )}
      </QueryView>
    </PageContainer>
  )
}
