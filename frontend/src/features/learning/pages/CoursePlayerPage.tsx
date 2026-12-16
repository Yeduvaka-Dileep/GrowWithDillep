import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { useParams, useSearchParams } from 'react-router'

import { EmptyState, NotFoundView, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer } from '@/components/layout'
import { AppButton, AppChip, AppPaper, AppText, Grid, Stack } from '@/components/ui'
import { useAuth } from '@/features/auth'
import {
  courseLessons,
  courseTarget,
  courseType,
  LESSON_KIND_LABEL,
  useCourse,
  type Course,
  type Lesson,
} from '@/features/catalog'
import { AccessBadge, useAccess } from '@/features/library'
import { useDocumentTitle, useNow } from '@/hooks'

import { LessonActions } from '../components/LessonActions'
import { LessonList } from '../components/LessonList'
import { LessonViewer } from '../components/LessonViewer'
import { ProtectedFrame } from '../components/ProtectedFrame'
import { downloadLessonFile } from '../download'
import { useDownloads } from '../hooks/useDownloads'
import { useLessonFile } from '../hooks/useLessonFile'
import { lessonPolicy, watermarkText } from '../utils'

/** `/learn/:slug?lesson=` — the course player for free and paid courses (signed-in learners). */
export function CoursePlayerPage() {
  const { slug } = useParams()
  const query = useCourse(slug)
  useDocumentTitle(query.data ? `Learn · ${query.data.title}` : 'Learn')
  return (
    <QueryView
      query={query}
      loading={<PageSkeleton variant="detail" />}
      notFound={
        <NotFoundView
          title="Course not found"
          description="This course does not exist or is no longer available."
          backTo="/courses"
          backLabel="Browse courses"
        />
      }
    >
      {(course) => <Player key={course.id} course={course} />}
    </QueryView>
  )
}

function Player({ course }: { course: Course }) {
  const { user } = useAuth()
  const now = useNow()
  const access = useAccess(courseTarget(course))
  const downloads = useDownloads()
  const [params, setParams] = useSearchParams()
  const type = courseType(course)
  const lessons = courseLessons(course)
  const policyOf = (l: Pick<Lesson, 'kind' | 'isPreview'>) =>
    lessonPolicy({ courseType: type, access, kind: l.kind, isPreview: l.isPreview })
  const firstOpen = lessons.find((l) => policyOf(l).canOpen) ?? lessons[0]
  const lesson = lessons.find((l) => l.id === params.get('lesson')) ?? firstOpen
  const opened = useLessonFile(
    course.slug,
    lesson?.id ?? '',
    Boolean(lesson && user && policyOf(lesson).canOpen && lesson.kind !== 'article'),
  )
  const file = opened.data

  if (!lesson || !user) {
    return (
      <PageContainer>
        <EmptyState title="No lessons yet" description="The team is still adding this course." />
      </PageContainer>
    )
  }
  // Nothing to download: a YouTube video, or a file that was not added yet.
  const policy = { ...policyOf(lesson) }
  if (!lesson.file) policy.canDownload = false
  const select = (id: string) => setParams({ lesson: id }, { replace: true })

  return (
    <PageContainer maxWidth="xl">
      <Stack spacing={1} sx={{ mb: 3, displayPrint: 'none' }}>
        <div>
          <AppButton size="small" startIcon={<ArrowBackIcon />} to={`/courses/${course.slug}`}>
            Course page
          </AppButton>
        </div>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <AppText variant="h4" component="h1">
            {course.title}
          </AppText>
          <AppChip
            size="small"
            color={type === 'free' ? 'success' : 'primary'}
            label={type === 'free' ? 'Free resource' : 'Paid course'}
          />
          <AccessBadge access={access} />
        </Stack>
      </Stack>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            <div>
              <AppText variant="overline" color="text.secondary">
                {lesson.moduleTitle} · {LESSON_KIND_LABEL[lesson.kind]}
              </AppText>
              <AppText variant="h5" component="h2">
                {lesson.title}
              </AppText>
            </div>
            {policy.canOpen ? (
              <>
                <ProtectedFrame
                  isProtected={policy.isProtected}
                  watermark={file?.youtubeId ? null : watermarkText(user, now)}
                >
                  <LessonViewer
                    lesson={lesson}
                    isProtected={policy.isProtected}
                    fileUrl={file?.fileUrl ?? null}
                    youtubeId={file?.youtubeId}
                  />
                </ProtectedFrame>
                <LessonActions
                  policy={policy}
                  isSaved={downloads.isSaved(lesson.id)}
                  onDownload={() => {
                    if (file?.downloadUrl) {
                      downloadLessonFile(file.downloadUrl, lesson.file?.name ?? lesson.title)
                    }
                  }}
                  onPrint={() => window.print()}
                  onToggleSave={() =>
                    downloads.isSaved(lesson.id)
                      ? downloads.remove(lesson.id)
                      : downloads.save(course.id, lesson.id)
                  }
                />
              </>
            ) : (
              <EmptyState
                icon={<LockOutlinedIcon />}
                title={
                  policy.lockedReason === 'renew'
                    ? 'Your access has ended'
                    : 'This lesson is locked'
                }
                description={
                  policy.lockedReason === 'renew'
                    ? 'Renew to open it again. Lessons you saved to your account unlock too.'
                    : 'Buy a plan to open every lesson of this course.'
                }
                action={
                  <AppButton variant="contained" to={`/courses/${course.slug}#plans`}>
                    {policy.lockedReason === 'renew' ? 'Renew access' : 'See plans'}
                  </AppButton>
                }
              />
            )}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }} sx={{ displayPrint: 'none' }}>
          <AppPaper variant="outlined" sx={{ p: 1.5, position: { md: 'sticky' }, top: { md: 88 } }}>
            <LessonList
              modules={course.modules}
              selectedId={lesson.id}
              isLocked={(l) => !policyOf(l).canOpen}
              onSelect={select}
            />
          </AppPaper>
        </Grid>
      </Grid>
    </PageContainer>
  )
}
