import { AppChip } from '@/components/ui'
import { COURSE_STATUS_LABEL, type CourseStatus } from '@/features/catalog'

const COLOR = { published: 'success', draft: 'default', archived: 'warning' } as const

export type CourseStatusChipProps = { status: CourseStatus }

export function CourseStatusChip({ status }: CourseStatusChipProps) {
  return (
    <AppChip
      size="small"
      color={COLOR[status]}
      variant={status === 'published' ? 'filled' : 'outlined'}
      label={COURSE_STATUS_LABEL[status]}
    />
  )
}
