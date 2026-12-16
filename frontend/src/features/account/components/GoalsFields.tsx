import { Controller, type Control } from 'react-hook-form'

import { AppChoiceChips, AppText, Grid, Stack } from '@/components/ui'
import { FormSelect, FormTextField } from '@/components/ui/form'
import {
  INDIAN_STATES,
  LEARNER_TYPE_LABEL,
  QUALIFICATION_LABEL,
  type LearnerType,
  type Qualification,
} from '@/features/auth'
import { useCategories } from '@/features/catalog'

import type { GoalsFormValues } from '../schemas'

export type GoalsFieldsProps = { control: Control<GoalsFormValues> }

const notSaid = { value: '', label: 'Prefer not to say' }

const LEARNER_TYPES = Object.entries(LEARNER_TYPE_LABEL) as [LearnerType, string][]
const QUALIFICATIONS = Object.entries(QUALIFICATION_LABEL) as [Qualification, string][]

/**
 * "What are you preparing for?" + who you are. The goal options are the catalogue categories
 * (admin-managed), so a new category appears here without a code change.
 */
export function GoalsFields({ control }: GoalsFieldsProps) {
  const categories = useCategories().data ?? []
  return (
    <Stack spacing={3}>
      <Controller
        control={control}
        name="interests"
        render={({ field, fieldState }) => (
          <Stack spacing={1}>
            <AppText variant="subtitle2" id="goals-label">
              What are you preparing for? *
            </AppText>
            <AppText variant="body2" color="text.secondary">
              We show these courses, offers and exam dates first. Pick one or more.
            </AppText>
            <AppChoiceChips
              aria-label="What are you preparing for?"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              value={field.value}
              onChange={field.onChange}
            />
            {fieldState.error ? (
              <AppText variant="caption" color="error" role="alert">
                {fieldState.error.message}
              </AppText>
            ) : null}
          </Stack>
        )}
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormSelect
            control={control}
            name="learnerType"
            label="I am a"
            fullWidth
            options={[notSaid, ...LEARNER_TYPES.map(([value, label]) => ({ value, label }))]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormSelect
            control={control}
            name="qualification"
            label="Highest qualification"
            fullWidth
            options={[notSaid, ...QUALIFICATIONS.map(([value, label]) => ({ value, label }))]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormSelect
            control={control}
            name="state"
            label="State"
            fullWidth
            helperText="For state exams and local job alerts"
            options={[notSaid, ...INDIAN_STATES.map((state) => ({ value: state, label: state }))]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormTextField
            control={control}
            name="city"
            label="City"
            fullWidth
            autoComplete="address-level2"
          />
        </Grid>
        <Grid size={12}>
          <FormTextField
            control={control}
            name="targetExam"
            label="Target exam (optional)"
            placeholder="e.g. SSC CGL 2027, IBPS PO"
            fullWidth
          />
        </Grid>
      </Grid>
    </Stack>
  )
}
