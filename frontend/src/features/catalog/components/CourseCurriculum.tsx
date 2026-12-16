import LockOutlinedIcon from '@mui/icons-material/LockOutlined'

import {
  AppAccordion,
  AppChip,
  AppLink,
  AppText,
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@/components/ui'
import { formatDuration, pluralize } from '@/lib/format'

import type { CourseModule, Lesson } from '../types'
import { LESSON_KIND_LABEL } from '../utils'
import { LessonKindIcon } from './LessonKindIcon'

const KIND_LABEL = LESSON_KIND_LABEL

const lessonSize = (lesson: Lesson) => {
  if (lesson.pages !== undefined) return pluralize(lesson.pages, 'page')
  if (lesson.durationMin !== undefined) return formatDuration(lesson.durationMin)
  return ''
}

export type CourseCurriculumProps = {
  slug: string
  modules: readonly CourseModule[]
  /** Whether the viewer can open every lesson; previews are always open. */
  canViewAll: boolean
}

/**
 * Modules → lessons. Lessons the viewer may open (all of them, or the free previews) are links to the
 * player; the others show a lock.
 */
export function CourseCurriculum({ slug, modules, canViewAll }: CourseCurriculumProps) {
  return (
    <Box>
      {modules.map((module, index) => {
        const minutes = module.lessons.reduce((sum, l) => sum + (l.durationMin ?? 0), 0)
        return (
          <AppAccordion
            key={module.id}
            // Free previews are never hidden in a closed module.
            defaultExpanded={
              index === 0 || (!canViewAll && module.lessons.some((l) => l.isPreview))
            }
            title={
              <Stack sx={{ minWidth: 0 }}>
                <AppText variant="subtitle1" component="span">
                  {module.title}
                </AppText>
                <AppText variant="body2" color="text.secondary" component="span">
                  {pluralize(module.lessons.length, 'lesson')}
                  {minutes > 0 ? ` · ${formatDuration(minutes)}` : ''}
                </AppText>
              </Stack>
            }
          >
            <List disablePadding dense>
              {module.lessons.map((lesson) => {
                const isOpen = canViewAll || lesson.isPreview
                return (
                  <ListItem
                    key={lesson.id}
                    disableGutters
                    secondaryAction={
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        {lesson.isPreview && !canViewAll ? (
                          <AppChip size="small" color="info" variant="outlined" label="Preview" />
                        ) : null}
                        <AppText variant="body2" color="text.secondary">
                          {lessonSize(lesson)}
                        </AppText>
                        {isOpen ? null : (
                          <LockOutlinedIcon
                            fontSize="small"
                            color="disabled"
                            titleAccess="Locked"
                          />
                        )}
                      </Stack>
                    }
                    sx={{
                      pr: { xs: 14, sm: 18 },
                      // The link covers the whole row, "Preview" included.
                      position: 'relative',
                      '& .MuiListItemSecondaryAction-root': { pointerEvents: 'none' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <LessonKindIcon
                        kind={lesson.kind}
                        fontSize="small"
                        aria-hidden={false}
                        titleAccess={KIND_LABEL[lesson.kind]}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        isOpen ? (
                          <AppLink
                            to={`/learn/${slug}?lesson=${encodeURIComponent(lesson.id)}`}
                            sx={{ '&::after': { content: '""', position: 'absolute', inset: 0 } }}
                          >
                            {lesson.title}
                          </AppLink>
                        ) : (
                          lesson.title
                        )
                      }
                    />
                  </ListItem>
                )
              })}
            </List>
          </AppAccordion>
        )
      })}
    </Box>
  )
}
