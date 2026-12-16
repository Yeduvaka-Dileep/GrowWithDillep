import { AppChip, AppHeading, AppLink, AppText, Box, Container, Stack } from '@/components/ui'
import { WishlistButton } from '@/features/cart'
import { AccessBadge, type AccessInfo } from '@/features/library'
import { formatCount, formatDate } from '@/lib/format'

import type { Category, Course } from '../types'
import { CourseMeta, CourseRating } from './CourseMeta'

export type CourseHeroProps = {
  course: Course
  category?: Category
  access: AccessInfo | undefined
}

/** Top band of the course page: category, title, subtitle, rating, instructor, meta. */
export function CourseHero({ course, category, access }: CourseHeroProps) {
  return (
    <Box
      component="header"
      sx={(theme) => ({
        bgcolor: 'action.hover',
        borderBottom: `1px solid ${(theme.vars ?? theme).palette.divider}`,
        py: { xs: 4, md: 6 },
      })}
    >
      <Container maxWidth="lg">
        <Stack spacing={1.5} sx={{ maxWidth: { md: '66%' } }}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}
          >
            {category ? (
              <AppLink to={`/courses?category=${category.id}`} variant="overline">
                {category.name}
              </AppLink>
            ) : null}
            {course.status === 'draft' ? (
              <AppChip size="small" color="warning" label="Draft — hidden from learners" />
            ) : null}
            <AccessBadge access={access} size="medium" />
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
            <AppHeading level={1} look="h3" sx={{ flexGrow: 1 }}>
              {course.title}
            </AppHeading>
            {access?.canView ? null : (
              <WishlistButton courseId={course.id} courseTitle={course.title} />
            )}
          </Stack>
          {course.subtitle ? (
            <AppText variant="h6" component="p" color="text.secondary" sx={{ fontWeight: 400 }}>
              {course.subtitle}
            </AppText>
          ) : null}
          <Stack
            direction="row"
            sx={{ flexWrap: 'wrap', columnGap: 3, rowGap: 1, alignItems: 'center' }}
          >
            <CourseRating course={course} />
            {course.learnersCount > 0 ? (
              <AppText variant="body2" color="text.secondary">
                {formatCount(course.learnersCount)} learners
              </AppText>
            ) : null}
          </Stack>
          {course.instructor.name ? (
            <AppText variant="body2">
              By <strong>{course.instructor.name}</strong>
              {course.instructor.title ? `, ${course.instructor.title}` : null}
            </AppText>
          ) : null}
          <CourseMeta course={course} />
          <AppText variant="caption" color="text.secondary">
            {course.language} · Last updated {formatDate(course.updatedAt)}
          </AppText>
        </Stack>
      </Container>
    </Box>
  )
}
