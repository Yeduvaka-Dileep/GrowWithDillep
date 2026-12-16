import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive'
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'

import {
  AppButton,
  AppCard,
  AppChip,
  AppText,
  CardContent,
  Stack,
  type AppChipProps,
} from '@/components/ui'
import { formatDate } from '@/lib/format'

import type { Exam, ExamPhase } from '../types'
import { daysLeft, EXAM_PHASE_LABEL, examPhase } from '../utils'

const PHASE_COLOR: Record<ExamPhase, AppChipProps['color']> = {
  apply_open: 'success',
  apply_soon: 'info',
  exam_upcoming: 'warning',
  done: 'default',
}

export type ExamCardProps = {
  exam: Exam
  now: number
  categoryName?: string
  /** The prep course page, when the exam has one. */
  courseHref?: string
  reminded: boolean
  onToggleReminder: () => void
}

function DateRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
      <AppText component="dt" variant="body2" color="text.secondary">
        {label}
      </AppText>
      <AppText component="dd" variant="body2" sx={{ m: 0, fontWeight: 600 }}>
        {value}
      </AppText>
    </Stack>
  )
}

export function ExamCard({
  exam,
  now,
  categoryName,
  courseHref,
  reminded,
  onToggleReminder,
}: ExamCardProps) {
  const phase = examPhase(exam, now)
  const closingIn = phase === 'apply_open' ? daysLeft(exam.applyEndsAt, now) : null
  return (
    <AppCard component="article" sx={{ height: '100%' }}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, height: '100%' }}>
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          <AppChip size="small" color={PHASE_COLOR[phase]} label={EXAM_PHASE_LABEL[phase]} />
          {closingIn !== null && closingIn <= 5 ? (
            <AppChip
              size="small"
              color="error"
              variant="outlined"
              label={closingIn === 0 ? 'Closes today' : `Closes in ${closingIn} days`}
            />
          ) : null}
          {categoryName ? <AppChip size="small" variant="outlined" label={categoryName} /> : null}
        </Stack>
        <div>
          <AppText variant="h6" component="h2">
            {exam.name}
          </AppText>
          <AppText variant="body2" color="text.secondary">
            {exam.conductingBody}
          </AppText>
        </div>
        <Stack component="dl" spacing={0.5} sx={{ m: 0 }}>
          <DateRow
            label="Apply"
            value={`${formatDate(exam.applyStartsAt)} – ${formatDate(exam.applyEndsAt)}`}
          />
          <DateRow
            label="Exam"
            value={exam.examDate ? formatDate(exam.examDate) : 'To be announced'}
          />
        </Stack>
        {exam.notes ? (
          <AppText variant="body2" color="text.secondary">
            {exam.notes}
          </AppText>
        ) : null}
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mt: 'auto' }}>
          {phase === 'done' ? null : (
            <AppButton
              size="small"
              variant={reminded ? 'contained' : 'outlined'}
              startIcon={reminded ? <NotificationsActiveIcon /> : <NotificationsNoneIcon />}
              aria-pressed={reminded}
              onClick={onToggleReminder}
            >
              {reminded ? 'Reminder on' : 'Remind me'}
            </AppButton>
          )}
          {courseHref ? (
            <AppButton size="small" to={courseHref}>
              Prepare for it
            </AppButton>
          ) : null}
          <AppButton
            size="small"
            to={exam.officialUrl}
            endIcon={<OpenInNewIcon fontSize="small" />}
          >
            Official site
          </AppButton>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
