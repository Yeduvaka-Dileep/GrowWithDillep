import CheckIcon from '@mui/icons-material/Check'
import { useEffect } from 'react'
import { useLocation, useParams } from 'react-router'

import { NotFoundView, PageSkeleton, QueryView } from '@/components/feedback'
import { PageSection } from '@/components/layout'
import { AppAvatar, AppPaper, AppText, Box, Container, Grid, Stack } from '@/components/ui'
import { useAccess } from '@/features/library'
import { canReview, CourseReviews } from '@/features/reviews'
import { useDocumentTitle } from '@/hooks'

import { CourseCurriculum } from '../components/CourseCurriculum'
import { CourseHero } from '../components/CourseHero'
import { FreeCoursePanel } from '../components/FreeCoursePanel'
import { PurchasePanel } from '../components/PurchasePanel'
import { useCategories, useCourse, useProductsFor } from '../hooks/useCatalog'
import type { Course } from '../types'
import { courseTarget, isFreeCourse } from '../utils'

export function CourseDetailPage() {
  const { slug } = useParams()
  const query = useCourse(slug)
  useDocumentTitle(query.data?.title ?? 'Course')

  return (
    <QueryView
      query={query}
      loading={
        <Container maxWidth="lg">
          <PageSkeleton variant="detail" />
        </Container>
      }
      notFound={
        <NotFoundView
          title="Course not found"
          description="This course does not exist or is no longer available."
          backTo="/courses"
          backLabel="Browse courses"
        />
      }
    >
      {(course) => <CourseDetail course={course} />}
    </QueryView>
  )
}

function CourseDetail({ course }: { course: Course }) {
  const access = useAccess(courseTarget(course))
  const products = useProductsFor(course.path)
  const category = useCategories().data?.find((c) => c.id === course.categoryId)
  const { hash } = useLocation()
  // Free resources may leave any of these out: only filled-in parts are shown.
  const { instructor } = course
  const hasInstructor = Boolean(instructor.name || instructor.title || instructor.bio)

  // "Renew" links point at #plans; scroll there once the panel is rendered.
  useEffect(() => {
    if (hash && access)
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [hash, access])

  return (
    <>
      <CourseHero course={course} category={category} access={access} />
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
        <Grid container spacing={{ xs: 3, md: 5 }}>
          <Grid size={{ xs: 12, md: 4 }} sx={{ order: { xs: 0, md: 1 } }}>
            {isFreeCourse(course) ? (
              <FreeCoursePanel course={course} />
            ) : (
              <PurchasePanel key={course.id} course={course} access={access} products={products} />
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 8 }} sx={{ order: { xs: 1, md: 0 } }}>
            {course.outcomes.length > 0 ? (
              <AppPaper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
                <AppText variant="h5" component="h2" sx={{ mb: 2 }}>
                  What you will learn
                </AppText>
                <Grid container spacing={1.5} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                  {course.outcomes.map((outcome) => (
                    <Grid key={outcome} size={{ xs: 12, sm: 6 }} component="li">
                      <Stack direction="row" spacing={1}>
                        <CheckIcon fontSize="small" color="success" aria-hidden sx={{ mt: 0.25 }} />
                        <AppText variant="body2">{outcome}</AppText>
                      </Stack>
                    </Grid>
                  ))}
                </Grid>
              </AppPaper>
            ) : null}

            {course.modules.length > 0 ? (
              <PageSection title="Curriculum" id="curriculum" sx={{ pb: 0 }}>
                <CourseCurriculum
                  slug={course.slug}
                  modules={course.modules}
                  canViewAll={access?.canView ?? false}
                />
              </PageSection>
            ) : null}

            {course.description.length > 0 ? (
              <PageSection title="About this course" id="about" sx={{ pb: 0 }}>
                <Stack spacing={2}>
                  {course.description.map((paragraph) => (
                    <AppText key={paragraph}>{paragraph}</AppText>
                  ))}
                </Stack>
              </PageSection>
            ) : null}

            {hasInstructor ? (
              <PageSection title="Your instructor" id="instructor" sx={{ pb: 0 }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
                  <AppAvatar
                    name={instructor.name || instructor.title}
                    sx={{ width: 56, height: 56, bgcolor: 'secondary.main' }}
                  />
                  <Box>
                    <AppText variant="subtitle1">{instructor.name}</AppText>
                    <AppText variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      {instructor.title}
                    </AppText>
                    <AppText variant="body2">{instructor.bio}</AppText>
                  </Box>
                </Stack>
              </PageSection>
            ) : null}

            <CourseReviews
              courseId={course.id}
              courseTitle={course.title}
              canReview={canReview(access?.state)}
            />
          </Grid>
        </Grid>
      </Container>
    </>
  )
}
