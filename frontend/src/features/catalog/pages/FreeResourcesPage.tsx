import SearchOffIcon from '@mui/icons-material/SearchOff'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import { AppButton, AppText } from '@/components/ui'
import { useDocumentTitle, useUrlFilters } from '@/hooks'
import { pluralize } from '@/lib/format'

import { CourseGrid } from '../components/CourseGrid'
import { FreeCourseFilters } from '../components/FreeCourseFilters'
import { useCategories, useFreeCourses } from '../hooks/useCatalog'
import type { FreeCourseFilters as Filters, FreeCourseSort, LessonKind, Level } from '../types'
import { DEFAULT_FREE_FILTERS, FREE_SORT_LABEL, LESSON_KIND_LABEL, LEVEL_LABEL } from '../utils'

/** Reads filters from the URL, ignoring unknown values (links can be edited by hand). */
function parse(p: URLSearchParams): Filters {
  const level = p.get('level') ?? ''
  const format = p.get('format') ?? ''
  const sort = p.get('sort') ?? ''
  return {
    q: p.get('q') ?? '',
    category: p.get('category') ?? '',
    level: level in LEVEL_LABEL ? (level as Level) : '',
    format: format in LESSON_KIND_LABEL ? (format as LessonKind) : '',
    sort: sort in FREE_SORT_LABEL ? (sort as FreeCourseSort) : DEFAULT_FREE_FILTERS.sort,
  }
}

/**
 * `/free-resources` — every free resource, with search and filters in the URL
 * (`?q&category&level&format&sort`). Free resources can be downloaded and printed.
 */
export function FreeResourcesPage() {
  useDocumentTitle('Free resources')
  const { filters, update, reset, search, setSearch, isFiltered } = useUrlFilters({
    defaults: DEFAULT_FREE_FILTERS,
    parse,
    searchKey: 'q',
  })
  const categories = useCategories().data ?? []
  const query = useFreeCourses(filters)

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Free"
        title="Free resources"
        subtitle="Notes, papers, videos and audio you can download, keep and print — free with an account."
      />
      <FreeCourseFilters
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        categories={categories}
        isFiltered={isFiltered}
        onChange={update}
        onReset={reset}
      />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="grid" />}
        isEmpty={(courses) => courses.length === 0}
        empty={
          <EmptyState
            icon={<SearchOffIcon fontSize="inherit" />}
            title="No free resources match your filters"
            description="Try a different search or clear the filters."
            action={
              <AppButton variant="outlined" onClick={reset}>
                Clear filters
              </AppButton>
            }
          />
        }
      >
        {(courses) => (
          <>
            <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }} role="status">
              {pluralize(courses.length, 'free resource')}
            </AppText>
            <CourseGrid courses={courses} headingLevel="h2" />
          </>
        )}
      </QueryView>
    </PageContainer>
  )
}
