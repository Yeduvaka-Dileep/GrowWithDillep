import LockOutlinedIcon from '@mui/icons-material/LockOutlined'

import {
  AppChip,
  AppText,
  Box,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@/components/ui'
import {
  LESSON_KIND_LABEL,
  LessonKindIcon,
  type CourseModule,
  type Lesson,
} from '@/features/catalog'

export type LessonListProps = {
  modules: readonly CourseModule[]
  selectedId: string | undefined
  /** Lessons the viewer cannot open show a lock (they stay selectable to show why). */
  isLocked: (lesson: Lesson) => boolean
  onSelect: (lessonId: string) => void
}

/** The course outline next to the viewer: modules with their lessons. */
export function LessonList({ modules, selectedId, isLocked, onSelect }: LessonListProps) {
  return (
    <Box component="nav" aria-label="Lessons">
      {modules.map((module) => (
        <Box key={module.id} sx={{ mb: 1 }}>
          <AppText variant="overline" color="text.secondary" component="h2" sx={{ px: 1 }}>
            {module.title}
          </AppText>
          <List dense disablePadding>
            {module.lessons.map((lesson) => {
              const locked = isLocked(lesson)
              return (
                <ListItemButton
                  key={lesson.id}
                  selected={lesson.id === selectedId}
                  aria-current={lesson.id === selectedId ? 'true' : undefined}
                  onClick={() => onSelect(lesson.id)}
                  sx={{ borderRadius: 1, minHeight: 44 }}
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    {locked ? (
                      <LockOutlinedIcon fontSize="small" aria-label="Locked" />
                    ) : (
                      <LessonKindIcon kind={lesson.kind} fontSize="small" />
                    )}
                  </ListItemIcon>
                  <ListItemText
                    primary={lesson.title}
                    secondary={LESSON_KIND_LABEL[lesson.kind]}
                    slotProps={{ primary: { variant: 'body2' } }}
                  />
                  {lesson.isPreview ? <AppChip size="small" label="Preview" /> : null}
                </ListItemButton>
              )
            })}
          </List>
        </Box>
      ))}
    </Box>
  )
}
