import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton } from '@/components/ui'
import { CourseGrid, useFeaturedCourses } from '@/features/catalog'

import type { FeaturedCoursesSection } from '../../types'
import { SectionShell } from './SectionShell'

export function FeaturedCoursesBlock({ section }: { section: FeaturedCoursesSection }) {
  const query = useFeaturedCourses(section.limit)
  return (
    <SectionShell
      id={section.id}
      title={section.heading}
      subtitle={section.subheading}
      action={
        <AppButton to="/courses" endIcon={<ArrowForwardIcon />} sx={{ flexShrink: 0 }}>
          View all
        </AppButton>
      }
    >
      <QueryView
        query={query}
        loading={<PageSkeleton variant="grid" count={section.limit} />}
        isEmpty={(courses) => courses.length === 0}
      >
        {(courses) => <CourseGrid courses={courses} />}
      </QueryView>
    </SectionShell>
  )
}
