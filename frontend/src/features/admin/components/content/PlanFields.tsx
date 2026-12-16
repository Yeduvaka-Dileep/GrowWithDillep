import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { useWatch, type Control } from 'react-hook-form'

import { AppIconButton, AppPaper, Grid, InputAdornment, Stack } from '@/components/ui'
import { FormSelect, FormSwitch, FormTextField } from '@/components/ui/form'

import type { CourseFormValues } from './courseSchema'

const rupee = {
  input: { startAdornment: <InputAdornment position="start">₹</InputAdornment> },
  htmlInput: { inputMode: 'decimal' as const },
}

export type PlanFieldsProps = {
  control: Control<CourseFormValues>
  index: number
  onRemove: () => void
}

/** One price (plan): label, amount, optional original price, how long access lasts. */
export function PlanFields({ control, index, onRemove }: PlanFieldsProps) {
  const base = `plans.${index}` as const
  const validityType = useWatch({ control, name: `${base}.validityType` })
  const label = useWatch({ control, name: `${base}.label` }) || `plan ${index + 1}`
  return (
    <AppPaper variant="outlined" sx={{ p: 2 }}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <FormTextField
            control={control}
            name={`${base}.label`}
            label="Plan name"
            size="small"
            placeholder="90 days"
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <FormTextField
            control={control}
            name={`${base}.amount`}
            label="Price"
            size="small"
            slotProps={rupee}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <FormTextField
            control={control}
            name={`${base}.compareAt`}
            label="Original price"
            size="small"
            slotProps={rupee}
            helperText="Optional, shown struck out"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <FormSelect
            control={control}
            name={`${base}.validityType`}
            label="Access lasts"
            size="small"
            options={[
              { value: 'days', label: 'A number of days' },
              { value: 'fixed', label: 'Until a fixed date' },
            ]}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          {validityType === 'days' ? (
            <FormTextField
              control={control}
              name={`${base}.days`}
              label="Days of access"
              size="small"
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              helperText="Counted from purchase"
            />
          ) : (
            <FormTextField
              control={control}
              name={`${base}.endsOn`}
              label="Last day of access"
              type="date"
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              helperText="Ends at 23:59 IST"
            />
          )}
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <FormSwitch control={control} name={`${base}.isRecommended`} label="Best value" />
            <AppIconButton aria-label={`Delete ${label}`} color="error" onClick={onRemove}>
              <DeleteOutlinedIcon />
            </AppIconButton>
          </Stack>
        </Grid>
      </Grid>
    </AppPaper>
  )
}
