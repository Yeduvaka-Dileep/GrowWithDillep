import AddIcon from '@mui/icons-material/Add'
import { useFieldArray, useFormState, type Control } from 'react-hook-form'

import { AppAlert, AppButton, AppText, Stack } from '@/components/ui'

import type { CourseFormValues } from './courseSchema'
import { newPlan } from './planSchema'
import { PlanFields } from './PlanFields'

export type CoursePlansEditorProps = { control: Control<CourseFormValues> }

/** The plans (prices) a paid course is sold at, e.g. "90 days ₹499", "Till exam day ₹899". */
export function CoursePlansEditor({ control }: CoursePlansEditorProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'plans', keyName: 'key' })
  const { errors } = useFormState({ control, name: 'plans' })
  const listError = errors.plans?.root?.message ?? errors.plans?.message
  return (
    <Stack spacing={2}>
      <AppText variant="body2" color="text.secondary">
        Learners choose one plan at checkout. Access ends when the plan ends; downloads saved in
        their account stop opening at the same time.
      </AppText>
      {fields.map((field, index) => (
        <PlanFields
          key={field.key}
          control={control}
          index={index}
          onRemove={() => remove(index)}
        />
      ))}
      {fields.length === 0 ? (
        <AppText variant="body2" color="text.secondary">
          No plans yet. A paid course without plans can be saved as a draft but not sold.
        </AppText>
      ) : null}
      {listError ? <AppAlert severity="error">{listError}</AppAlert> : null}
      <AppButton
        startIcon={<AddIcon />}
        onClick={() => append(newPlan())}
        sx={{ alignSelf: 'start' }}
      >
        Add plan
      </AppButton>
    </Stack>
  )
}
