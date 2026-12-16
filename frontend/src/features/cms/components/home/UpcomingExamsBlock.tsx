import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import { AppButton, Grid } from '@/components/ui'
import { useInterests } from '@/features/auth'
import { examPhase, sortExams, useExamReminders, useExams } from '@/features/careers'
import { useNow } from '@/hooks'

import type { UpcomingExamsSection } from '../../types'
import { ExamTeaser } from './ExamTeaser'
import { SectionShell } from './SectionShell'

/** The next exams for the viewer's goals (all goals when none chosen). Hidden when none are coming. */
export function UpcomingExamsBlock({ section }: { section: UpcomingExamsSection }) {
  const exams = useExams().data ?? []
  const { interests } = useInterests()
  const reminders = useExamReminders()
  const now = useNow()
  const upcoming = sortExams(exams, now, interests)
    .filter((e) => examPhase(e, now) !== 'done')
    .slice(0, section.limit)
  if (upcoming.length === 0) return null
  return (
    <SectionShell
      id={section.id}
      title={section.heading}
      subtitle={section.subheading}
      action={
        <AppButton to="/exams" endIcon={<ArrowForwardIcon />} sx={{ flexShrink: 0 }}>
          Full calendar
        </AppButton>
      }
    >
      <Grid container spacing={2}>
        {upcoming.map((exam) => (
          <Grid key={exam.id} size={{ xs: 12, md: 4 }}>
            <ExamTeaser
              exam={exam}
              now={now}
              reminded={reminders.ids.includes(exam.id)}
              onToggleReminder={() => reminders.toggle(exam.id)}
            />
          </Grid>
        ))}
      </Grid>
    </SectionShell>
  )
}
