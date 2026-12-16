import EventOutlinedIcon from '@mui/icons-material/EventOutlined'
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'

import { AppButton, AppPaper, AppText, Box, Stack } from '@/components/ui'
import { daysLeft, EXAM_PHASE_LABEL, examPhase, nextExamDate, type Exam } from '@/features/careers'
import { formatDate } from '@/lib/format'

/** A compact exam card for the homepage: what happens next, in how many days, and a reminder. */
export function ExamTeaser({
  exam,
  now,
  reminded,
  onToggleReminder,
}: {
  exam: Exam
  now: number
  reminded: boolean
  onToggleReminder: () => void
}) {
  const phase = examPhase(exam, now)
  const next = nextExamDate(exam, now)
  const days = next ? daysLeft(next, now) : null
  const what = {
    apply_soon: 'Applications open',
    apply_open: 'Last date to apply',
    exam_upcoming: 'Exam day',
    done: '',
  }[phase]
  return (
    <AppPaper
      variant="outlined"
      sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', gap: 1.5 }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Box
          aria-hidden
          sx={{
            width: 44,
            height: 44,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            flexShrink: 0,
          }}
        >
          <EventOutlinedIcon />
        </Box>
        <div>
          <AppText variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
            {exam.name}
          </AppText>
          <AppText variant="caption" color="text.secondary">
            {EXAM_PHASE_LABEL[phase]}
          </AppText>
        </div>
      </Stack>
      <AppText variant="body2">
        {what}: <strong>{next ? formatDate(next) : 'to be announced'}</strong>
        {days !== null ? (
          <AppText component="span" variant="body2" color={days <= 5 ? 'error' : 'text.secondary'}>
            {' '}
            ({days === 0 ? 'today' : `in ${days} days`})
          </AppText>
        ) : null}
      </AppText>
      <AppButton
        size="small"
        variant={reminded ? 'contained' : 'outlined'}
        startIcon={reminded ? <NotificationsActiveIcon /> : <NotificationsNoneIcon />}
        aria-pressed={reminded}
        aria-label={`${reminded ? 'Reminder on' : 'Remind me'}: ${exam.name}`}
        onClick={onToggleReminder}
        sx={{ alignSelf: 'flex-start', mt: 'auto' }}
      >
        {reminded ? 'Reminder on' : 'Remind me'}
      </AppButton>
    </AppPaper>
  )
}
