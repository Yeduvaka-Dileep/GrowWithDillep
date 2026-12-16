import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton } from '@/components/ui'
import { CourseGrid, useRecommendedCourses } from '@/features/catalog'

import type { RecommendedCoursesSection } from '../../types'
import { SectionShell } from './SectionShell'

/** Courses for the viewer's goals; renders nothing when none match (owned ones are left out). */
export function RecommendedCoursesBlock({ section }: { section: RecommendedCoursesSection }) {
  const query = useRecommendedCourses(section.limit, { onlyGoals: true })
  if (!query.isPending && (query.data ?? []).length === 0) return null
  return (
    <SectionShell
      id={section.id}
      title={section.heading}
      subtitle={section.subheading}
      action={
        <AppButton
          to="/courses?sort=recommended"
          endIcon={<ArrowForwardIcon />}
          sx={{ flexShrink: 0 }}
        >
          More for you
        </AppButton>
      }
    >
      <QueryView query={query} loading={<PageSkeleton variant="grid" count={section.limit} />}>
        {(courses) => <CourseGrid courses={courses} />}
      </QueryView>
    </SectionShell>
  )
}
