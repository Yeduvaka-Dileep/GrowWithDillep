import PlayCircleOutlinedIcon from '@mui/icons-material/PlayCircleOutlined'
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined'
import SignalCellularAltOutlinedIcon from '@mui/icons-material/SignalCellularAltOutlined'
import StarIcon from '@mui/icons-material/Star'

import { AppText, Stack } from '@/components/ui'
import { formatCount, formatDuration, pluralize } from '@/lib/format'

import type { Course } from '../types'
import { LEVEL_LABEL, courseStats } from '../utils'

/** "★ 4.8 (2,140)" — hidden for unrated courses. */
export function CourseRating({ course }: { course: Course }) {
  if (course.ratingCount === 0) return null
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
      <StarIcon fontSize="small" sx={{ color: 'warning.main' }} aria-hidden />
      <AppText variant="body2" sx={{ fontWeight: 600 }}>
        {course.rating.toFixed(1)}
      </AppText>
      <AppText variant="body2" color="text.secondary">
        ({formatCount(course.ratingCount)} ratings)
      </AppText>
    </Stack>
  )
}

/** Level · lessons · total duration, with icons. */
export function CourseMeta({ course }: { course: Course }) {
  const { lessonCount, durationMin } = courseStats(course)
  const items = [
    { icon: <SignalCellularAltOutlinedIcon fontSize="inherit" />, text: LEVEL_LABEL[course.level] },
    { icon: <PlayCircleOutlinedIcon fontSize="inherit" />, text: pluralize(lessonCount, 'lesson') },
    { icon: <ScheduleOutlinedIcon fontSize="inherit" />, text: formatDuration(durationMin) },
  ]
  return (
    <Stack
      direction="row"
      sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, color: 'text.secondary' }}
    >
      {items.map((item) => (
        <Stack
          key={item.text}
          direction="row"
          spacing={0.5}
          sx={{ alignItems: 'center', fontSize: 16 }}
        >
          <span aria-hidden>{item.icon}</span>
          <AppText variant="body2">{item.text}</AppText>
        </Stack>
      ))}
    </Stack>
  )
}
