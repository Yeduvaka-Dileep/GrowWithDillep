import { Grid } from '@/components/ui'

import { useCategories, useFromPrices } from '../hooks/useCatalog'
import type { Course } from '../types'
import { CourseCard } from './CourseCard'

export type CourseGridProps = {
  courses: readonly Course[]
  headingLevel?: 'h2' | 'h3'
}

/** Responsive course grid: 1 column on phones, 2 on tablets, 3–4 on desktops. */
export function CourseGrid({ courses, headingLevel }: CourseGridProps) {
  const categories = useCategories().data ?? []
  const fromPrice = useFromPrices()
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name
  return (
    <Grid container spacing={3} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {courses.map((course) => (
        <Grid key={course.id} size={{ xs: 12, sm: 6, lg: 4 }} component="li">
          <CourseCard
            course={course}
            categoryName={categoryName(course.categoryId)}
            fromPrice={fromPrice(course)}
            headingLevel={headingLevel}
          />
        </Grid>
      ))}
    </Grid>
  )
}
