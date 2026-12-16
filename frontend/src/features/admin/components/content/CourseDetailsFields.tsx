import type { Control, UseFormGetValues, UseFormSetValue } from 'react-hook-form'

import { Grid } from '@/components/ui'
import { FormSelect, FormTextField } from '@/components/ui/form'
import { LEVEL_LABEL, type Category, type Level } from '@/features/catalog'

import { slugify } from '../../utils'
import type { CourseFormValues } from './courseSchema'

const LEVEL_OPTIONS = (Object.keys(LEVEL_LABEL) as Level[]).map((value) => ({
  value,
  label: LEVEL_LABEL[value],
}))

export type CourseDetailsFieldsProps = {
  control: Control<CourseFormValues>
  categories: readonly Category[]
  getValues: UseFormGetValues<CourseFormValues>
  setValue: UseFormSetValue<CourseFormValues>
  /** Free resources: no field is mandatory. */
  allOptional?: boolean
}

/** Title, web address, texts, category, level, language, instructor and outcomes. */
export function CourseDetailsFields({
  control,
  categories,
  getValues,
  setValue,
  allOptional = false,
}: CourseDetailsFieldsProps) {
  // Suggest the web address from the title once, while it is still empty.
  const suggestSlug = () => {
    if (!getValues('slug') && getValues('title')) {
      setValue('slug', slugify(getValues('title')), { shouldValidate: true, shouldDirty: true })
    }
  }
  const required = !allOptional
  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="title"
          label={allOptional ? 'Title' : 'Course title'}
          required={required}
          onBlur={suggestSlug}
        />
      </Grid>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="slug"
          label="Web address"
          required={required}
          helperText={
            allOptional
              ? 'Leave it empty and it is made from the title. The page is /courses/<this>.'
              : 'Lowercase words with dashes. The course page is /courses/<this>.'
          }
        />
      </Grid>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="subtitle"
          label="Short description"
          required={required}
          helperText="One sentence shown on course cards."
        />
      </Grid>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="description"
          label="Full description"
          multiline
          minRows={4}
          required={required}
          helperText="Leave an empty line between paragraphs."
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <FormSelect
          control={control}
          name="categoryId"
          label="Category"
          required={required}
          options={[
            ...(allOptional ? [{ value: '', label: 'No category' }] : []),
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <FormSelect control={control} name="level" label="Level" options={LEVEL_OPTIONS} />
      </Grid>
      <Grid size={{ xs: 12, sm: 4 }}>
        <FormTextField control={control} name="language" label="Language" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="instructorName"
          label="Instructor name"
          required={required}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }}>
        <FormTextField
          control={control}
          name="instructorTitle"
          label="Instructor title"
          placeholder="e.g. SSC mentor, 9 years"
        />
      </Grid>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="instructorBio"
          label="Instructor bio"
          multiline
          minRows={2}
        />
      </Grid>
      <Grid size={12}>
        <FormTextField
          control={control}
          name="outcomes"
          label="What learners will get"
          multiline
          minRows={3}
          helperText="One point per line."
        />
      </Grid>
    </Grid>
  )
}
