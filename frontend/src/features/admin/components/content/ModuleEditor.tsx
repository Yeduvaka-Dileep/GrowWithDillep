import AddIcon from '@mui/icons-material/Add'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { useFieldArray, useWatch, type Control } from 'react-hook-form'

import { AppButton, AppIconButton, AppText, Box, Stack } from '@/components/ui'
import { FormTextField } from '@/components/ui/form'

import { newLesson, type CourseFormValues } from './courseSchema'
import { LessonEditor } from './LessonEditor'

export type ModuleEditorProps = {
  control: Control<CourseFormValues>
  index: number
  count: number
  onRemove: () => void
  onMove: (to: number) => void
}

/** A module: its title and its ordered lessons. */
export function ModuleEditor({ control, index, count, onRemove, onMove }: ModuleEditorProps) {
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: `modules.${index}.lessons`,
    keyName: 'key',
  })
  const title = useWatch({ control, name: `modules.${index}.title` }) || `Module ${index + 1}`

  return (
    <Box
      component="section"
      aria-label={`Module ${index + 1}`}
      sx={{ borderLeft: 3, borderColor: 'primary.main', pl: { xs: 1.5, md: 2 } }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: 2 }}>
        <FormTextField
          control={control}
          name={`modules.${index}.title`}
          label={`Module ${index + 1} title`}
          size="small"
        />
        <AppIconButton
          aria-label={`Move ${title} up`}
          disabled={index === 0}
          onClick={() => onMove(index - 1)}
        >
          <ArrowUpwardIcon fontSize="small" />
        </AppIconButton>
        <AppIconButton
          aria-label={`Move ${title} down`}
          disabled={index === count - 1}
          onClick={() => onMove(index + 1)}
        >
          <ArrowDownwardIcon fontSize="small" />
        </AppIconButton>
        <AppIconButton aria-label={`Delete ${title}`} color="error" onClick={onRemove}>
          <DeleteOutlinedIcon fontSize="small" />
        </AppIconButton>
      </Stack>
      {fields.length === 0 ? (
        <AppText variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          No lessons in this module yet.
        </AppText>
      ) : (
        <Stack component="ol" spacing={1.5} sx={{ p: 0, m: 0 }}>
          {fields.map((field, lessonIndex) => (
            <LessonEditor
              key={field.key}
              control={control}
              moduleIndex={index}
              lessonIndex={lessonIndex}
              position={`Lesson ${lessonIndex + 1} of ${fields.length} in ${title}`}
              onRemove={() => remove(lessonIndex)}
              onMoveUp={lessonIndex > 0 ? () => move(lessonIndex, lessonIndex - 1) : undefined}
              onMoveDown={
                lessonIndex < fields.length - 1
                  ? () => move(lessonIndex, lessonIndex + 1)
                  : undefined
              }
            />
          ))}
        </Stack>
      )}
      <AppButton
        startIcon={<AddIcon />}
        size="small"
        onClick={() => append(newLesson())}
        sx={{ mt: 1.5 }}
      >
        Add lesson
      </AppButton>
    </Box>
  )
}
