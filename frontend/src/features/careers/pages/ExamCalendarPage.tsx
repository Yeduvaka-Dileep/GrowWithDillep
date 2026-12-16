import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined'
import { useCallback, useMemo } from 'react'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import { AppButton, AppText, Grid } from '@/components/ui'
import { useAuth, useInterests } from '@/features/auth'
import { useCategories, useCoursesByIds } from '@/features/catalog'
import { useDocumentTitle, useNow, useUrlFilters } from '@/hooks'
import { pluralize } from '@/lib/format'

import { ExamCard } from '../components/ExamCard'
import { ExamFilterBar } from '../components/ExamFilterBar'
import { useExamReminders, useExams } from '../hooks/useCareers'
import type { ExamFilters, ExamPhase, ExamSort } from '../types'
import {
  conductingBodies,
  DEFAULT_EXAM_FILTERS,
  EXAM_PHASE_LABEL,
  EXAM_SORT_LABEL,
  examMonths,
  filterExams,
} from '../utils'

/**
 * Upcoming exams with application windows and exam dates, with search and filters kept in the URL
 * (`?q&goals&phase&body&month&finished&mine&sort`). Starts on the learner's goals (profile or
 * homepage choice); "Remind me" puts the dates into their notifications.
 */
export function ExamCalendarPage() {
  useDocumentTitle('Exam calendar')
  const query = useExams()
  const now = useNow()
  const { user } = useAuth()
  const { interests } = useInterests()
  const categories = useCategories().data ?? []
  const reminders = useExamReminders()

  const parse = useCallback(
    (p: URLSearchParams): ExamFilters => {
      const phase = p.get('phase') ?? ''
      const sort = p.get('sort') ?? ''
      return {
        q: p.get('q') ?? '',
        // No `goals` in the URL yet → start on the learner's goals.
        goals: p.has('goals') ? (p.get('goals') ?? '').split(',').filter(Boolean) : interests,
        phase: phase in EXAM_PHASE_LABEL ? (phase as ExamPhase) : '',
        body: p.get('body') ?? '',
        month: /^\d{4}-\d{2}$/.test(p.get('month') ?? '') ? (p.get('month') ?? '') : '',
        finished: p.get('finished') === '1',
        mine: p.get('mine') === '1',
        sort: sort in EXAM_SORT_LABEL ? (sort as ExamSort) : 'next',
      }
    },
    [interests],
  )
  const { filters, update, reset, search, setSearch, isFiltered } = useUrlFilters({
    defaults: DEFAULT_EXAM_FILTERS,
    parse,
    searchKey: 'q',
  })

  const all = query.data
  const bodies = useMemo(() => conductingBodies(all ?? []), [all])
  const months = useMemo(() => examMonths(all ?? []), [all])
  const courseIds = useMemo(
    () => (all ?? []).flatMap((e) => (e.courseId ? [e.courseId] : [])),
    [all],
  )
  const courses = useCoursesByIds(courseIds).data ?? []
  const slugOf = (id: string | null) => courses.find((c) => c.id === id)?.slug

  return (
    <PageContainer>
      <PageHeader
        title="Exam calendar"
        subtitle="Application windows and exam dates. Tap “Remind me” and we will alert you before every date."
      />
      <ExamFilterBar
        search={search}
        onSearchChange={setSearch}
        filters={filters}
        goals={categories}
        bodies={bodies}
        months={months}
        canFilterReminders={user !== null}
        isFiltered={isFiltered}
        onChange={update}
        onReset={reset}
      />
      <QueryView query={query} loading={<PageSkeleton variant="grid" count={6} />}>
        {(exams) => {
          const list = filterExams(exams, filters, now, reminders.ids)
          if (list.length === 0) {
            return (
              <EmptyState
                icon={<EventBusyOutlinedIcon />}
                title="No exams match"
                description="Try another search, choose other goals or show finished exams."
                action={
                  <AppButton variant="outlined" onClick={reset}>
                    Clear filters
                  </AppButton>
                }
              />
            )
          }
          return (
            <>
              <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }} role="status">
                {pluralize(list.length, 'exam')}
              </AppText>
              <Grid container spacing={2}>
                {list.map((exam) => {
                  const slug = slugOf(exam.courseId)
                  return (
                    <Grid key={exam.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                      <ExamCard
                        exam={exam}
                        now={now}
                        categoryName={categories.find((c) => c.id === exam.categoryId)?.name}
                        courseHref={slug ? `/courses/${slug}` : undefined}
                        reminded={reminders.ids.includes(exam.id)}
                        onToggleReminder={() => reminders.toggle(exam.id)}
                      />
                    </Grid>
                  )
                })}
              </Grid>
            </>
          )
        }}
      </QueryView>
    </PageContainer>
  )
}
