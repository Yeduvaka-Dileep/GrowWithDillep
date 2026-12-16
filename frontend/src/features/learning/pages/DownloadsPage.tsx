import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import LockClockOutlinedIcon from '@mui/icons-material/LockClockOutlined'
import { useMemo } from 'react'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import {
  AppAlert,
  AppButton,
  AppCard,
  AppIconButton,
  AppText,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@/components/ui'
import {
  courseLessons,
  courseTarget,
  LESSON_KIND_LABEL,
  LessonKindIcon,
  useCoursesByIds,
  type Course,
} from '@/features/catalog'
import { AccessBadge, useAccess } from '@/features/library'
import { useDocumentTitle } from '@/hooks'
import { formatDate } from '@/lib/format'

import { useDownloads } from '../hooks/useDownloads'
import type { SavedDownload } from '../types'
import { downloadState } from '../utils'

/**
 * `/downloads` — lessons the learner saved to their account from paid courses. They open only here,
 * in the protected viewer, and only while access to the course lasts; when it ends they lock until
 * the learner renews (nothing was ever stored on the device).
 */
export function DownloadsPage() {
  useDocumentTitle('My downloads')
  const query = useDownloads()
  const courseIds = useMemo(
    () => [...new Set((query.data ?? []).map((d) => d.courseId))],
    [query.data],
  )
  const courses = useCoursesByIds(courseIds).data ?? []

  return (
    <PageContainer>
      <PageHeader
        title="My downloads"
        subtitle="Lessons you saved from your paid courses. They stay in your account (not on your device) and open while your access lasts."
      />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="list" />}
        isEmpty={(items) => items.length === 0}
        empty={
          <EmptyState
            icon={<CloudDownloadOutlinedIcon />}
            title="No downloads yet"
            description="Open a lesson in one of your courses and choose “Save to my account”."
            action={
              <AppButton variant="outlined" to="/library">
                Go to My Library
              </AppButton>
            }
          />
        }
      >
        {(items) => (
          <Stack spacing={2}>
            {courses.map((course) => (
              <CourseDownloads
                key={course.id}
                course={course}
                items={items.filter((d) => d.courseId === course.id)}
                onRemove={query.remove}
              />
            ))}
          </Stack>
        )}
      </QueryView>
    </PageContainer>
  )
}

type CourseDownloadsProps = {
  course: Course
  items: readonly SavedDownload[]
  onRemove: (lessonId: string) => void
}

function CourseDownloads({ course, items, onRemove }: CourseDownloadsProps) {
  const access = useAccess(courseTarget(course))
  const state = downloadState(access)
  const lessons = courseLessons(course)
  return (
    <AppCard component="section" aria-label={course.title}>
      <CardContent>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
          <AppText variant="h6" component="h2" sx={{ flexGrow: 1 }}>
            {course.title}
          </AppText>
          <AccessBadge access={access} />
        </Stack>
        {state === 'available' ? null : (
          <AppAlert
            severity="warning"
            icon={<LockClockOutlinedIcon />}
            action={
              <AppButton color="inherit" size="small" to={`/courses/${course.slug}#plans`}>
                {state === 'expired' ? 'Renew' : 'See plans'}
              </AppButton>
            }
          >
            {state === 'expired' && access?.expiresAt
              ? `Your access ended on ${formatDate(access.expiresAt)}. These downloads are locked until you renew.`
              : 'You no longer have access to this course, so these downloads are locked.'}
          </AppAlert>
        )}
        <List dense>
          {items.map((item) => {
            const lesson = lessons.find((l) => l.id === item.lessonId)
            if (!lesson) return null
            return (
              <ListItem
                key={item.id}
                disableGutters
                secondaryAction={
                  <AppIconButton
                    aria-label={`Remove ${lesson.title} from downloads`}
                    onClick={() => onRemove(lesson.id)}
                  >
                    <DeleteOutlinedIcon />
                  </AppIconButton>
                }
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <LessonKindIcon kind={lesson.kind} />
                </ListItemIcon>
                <ListItemText
                  primary={lesson.title}
                  secondary={`${LESSON_KIND_LABEL[lesson.kind]} · saved ${formatDate(item.savedAt)}`}
                />
                {state === 'available' ? (
                  <AppButton
                    size="small"
                    sx={{ mr: 6 }}
                    to={`/learn/${course.slug}?lesson=${lesson.id}`}
                  >
                    Open
                  </AppButton>
                ) : null}
              </ListItem>
            )
          })}
        </List>
      </CardContent>
    </AppCard>
  )
}
