import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import { useNavigate } from 'react-router'

import {
  AppAlert,
  AppButton,
  AppCard,
  AppChip,
  AppHeading,
  AppText,
  CardContent,
  Stack,
} from '@/components/ui'
import { useRequireLogin } from '@/features/auth'
import { pluralize } from '@/lib/format'

import type { Course, LessonKind } from '../types'
import { LESSON_KIND_LABEL, resourceCounts } from '../utils'
import { LessonKindIcon } from './LessonKindIcon'

export type FreeCoursePanelProps = { course: Course }

/**
 * The free course page's call to action: what is inside, and "Open the course". Every resource of a
 * free course can be downloaded to the device and printed; like every action, opening it asks
 * visitors to log in first.
 */
export function FreeCoursePanel({ course }: FreeCoursePanelProps) {
  const navigate = useNavigate()
  const { guard } = useRequireLogin()
  const counts = Object.entries(resourceCounts(course)) as [LessonKind, number][]
  return (
    <AppCard sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <AppChip color="success" label="Free resource" />
          </Stack>
          <AppHeading level={2} look="h6">
            What is inside
          </AppHeading>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            {counts.map(([kind, count]) => (
              <AppChip
                key={kind}
                variant="outlined"
                icon={<LessonKindIcon kind={kind} />}
                label={`${count} ${LESSON_KIND_LABEL[kind]}${count === 1 ? '' : 's'}`}
              />
            ))}
          </Stack>
          <AppAlert severity="success" icon={<DownloadOutlinedIcon />}>
            Download every resource to your device and keep it. PDFs, documents and notes can be
            printed too.
          </AppAlert>
          <AppButton
            variant="contained"
            size="large"
            onClick={guard(() => void navigate(`/learn/${course.slug}`))}
          >
            Open the course
          </AppButton>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
            <PrintOutlinedIcon fontSize="small" aria-hidden />
            <AppText variant="caption">
              {pluralize(course.modules.flatMap((m) => m.lessons).length, 'resource')} · free with
              an account
            </AppText>
          </Stack>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
