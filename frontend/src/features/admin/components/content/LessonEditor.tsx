import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { useWatch, type Control } from 'react-hook-form'

import { AppIconButton, AppPaper, Grid, Stack } from '@/components/ui'
import { FormSelect, FormSwitch, FormTextField } from '@/components/ui/form'
import { LESSON_KIND_LABEL, type LessonKind } from '@/features/catalog'

import { LESSON_SIZE, type CourseFormValues } from './courseSchema'
import { LessonFileField } from './LessonFileField'
import { LessonVideoField } from './LessonVideoField'

const KIND_OPTIONS = (Object.keys(LESSON_KIND_LABEL) as LessonKind[]).map((kind) => ({
  value: kind,
  label: LESSON_KIND_LABEL[kind],
}))

export type LessonEditorProps = {
  control: Control<CourseFormValues>
  moduleIndex: number
  lessonIndex: number
  /** Position text for screen readers, e.g. "Lesson 2 of 5". */
  position: string
  onRemove: () => void
  onMoveUp?: () => void
  onMoveDown?: () => void
}

/** One lesson: title, type, length, free preview, and its file (or text for an article). */
export function LessonEditor({
  control,
  moduleIndex,
  lessonIndex,
  position,
  onRemove,
  onMoveUp,
  onMoveDown,
}: LessonEditorProps) {
  const base = `modules.${moduleIndex}.lessons.${lessonIndex}` as const
  const kind = useWatch({ control, name: `${base}.kind` })
  const title = useWatch({ control, name: `${base}.title` })
  const unit = LESSON_SIZE[kind]
  const label = title || position

  return (
    <AppPaper
      variant="outlined"
      component="li"
      sx={{ p: 2, listStyle: 'none' }}
      aria-label={position}
    >
      <Grid container spacing={2} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <FormTextField
            control={control}
            name={`${base}.title`}
            label="Lesson title"
            size="small"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <FormSelect
            control={control}
            name={`${base}.kind`}
            label="Type"
            size="small"
            options={KIND_OPTIONS}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          {unit ? (
            <FormTextField
              control={control}
              name={`${base}.size`}
              label={unit === 'minutes' ? 'Minutes' : 'Pages'}
              size="small"
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
          ) : null}
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <FormSwitch control={control} name={`${base}.isPreview`} label="Free preview" />
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          {kind === 'article' ? (
            <FormTextField
              control={control}
              name={`${base}.text`}
              label="Article text"
              size="small"
              multiline
              minRows={3}
              helperText="Leave a blank line between paragraphs."
            />
          ) : kind === 'video' ? (
            <LessonVideoField control={control} base={base} label={label} />
          ) : (
            <LessonFileField control={control} base={base} label={label} />
          )}
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack direction="row" sx={{ justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
            <AppIconButton aria-label={`Move ${label} up`} onClick={onMoveUp} disabled={!onMoveUp}>
              <ArrowUpwardIcon fontSize="small" />
            </AppIconButton>
            <AppIconButton
              aria-label={`Move ${label} down`}
              onClick={onMoveDown}
              disabled={!onMoveDown}
            >
              <ArrowDownwardIcon fontSize="small" />
            </AppIconButton>
            <AppIconButton aria-label={`Delete ${label}`} onClick={onRemove} color="error">
              <DeleteOutlinedIcon fontSize="small" />
            </AppIconButton>
          </Stack>
        </Grid>
      </Grid>
    </AppPaper>
  )
}
