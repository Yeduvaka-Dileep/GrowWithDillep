import {
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  MenuItem,
  Switch,
  TextField,
  type TextFieldProps,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form'

import { AppPasswordField, type AppPasswordFieldProps } from './AppPasswordField'

type ControlledProps<T extends FieldValues> = {
  name: FieldPath<T>
  control: Control<T>
}

export type FormTextFieldProps<T extends FieldValues> = ControlledProps<T> &
  Omit<TextFieldProps, 'name' | 'value' | 'onChange' | 'error'>

/**
 * TextField connected to react-hook-form. Shows the field's validation message automatically.
 * An `onBlur` you pass runs after the form's own blur handling.
 */
export function FormTextField<T extends FieldValues>({
  name,
  control,
  helperText,
  onBlur,
  ...rest
}: FormTextFieldProps<T>) {
  const { field, fieldState } = useController({ name, control })
  return (
    <TextField
      {...rest}
      name={field.name}
      value={field.value ?? ''}
      onChange={field.onChange}
      onBlur={(event) => {
        field.onBlur()
        onBlur?.(event)
      }}
      inputRef={field.ref}
      error={Boolean(fieldState.error)}
      helperText={fieldState.error?.message ?? helperText}
    />
  )
}

export type FormPasswordFieldProps<T extends FieldValues> = ControlledProps<T> &
  Omit<AppPasswordFieldProps, 'name' | 'value' | 'onChange' | 'error'>

/** Password field (with the show/hide eye) connected to react-hook-form. */
export function FormPasswordField<T extends FieldValues>({
  name,
  control,
  helperText,
  ...rest
}: FormPasswordFieldProps<T>) {
  const { field, fieldState } = useController({ name, control })
  return (
    <AppPasswordField
      {...rest}
      name={field.name}
      value={field.value ?? ''}
      onChange={field.onChange}
      onBlur={field.onBlur}
      inputRef={field.ref}
      error={Boolean(fieldState.error)}
      helperText={fieldState.error?.message ?? helperText}
    />
  )
}

export type FormSelectProps<T extends FieldValues> = FormTextFieldProps<T> & {
  options: readonly { value: string; label: string; disabled?: boolean }[]
}

/** Select connected to react-hook-form (string field). */
export function FormSelect<T extends FieldValues>({ options, ...rest }: FormSelectProps<T>) {
  return (
    <FormTextField {...rest} select>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </MenuItem>
      ))}
    </FormTextField>
  )
}

export type FormSwitchProps<T extends FieldValues> = ControlledProps<T> & {
  label: ReactNode
  helperText?: ReactNode
  disabled?: boolean
}

/** On/off switch connected to react-hook-form (boolean field). */
export function FormSwitch<T extends FieldValues>({
  name,
  control,
  label,
  helperText,
  disabled,
}: FormSwitchProps<T>) {
  const { field } = useController({ name, control })
  return (
    <FormControl>
      <FormControlLabel
        label={label}
        disabled={disabled}
        control={
          <Switch
            name={field.name}
            checked={Boolean(field.value)}
            onChange={(event) => field.onChange(event.target.checked)}
            onBlur={field.onBlur}
            slotProps={{ input: { ref: field.ref } }}
          />
        }
      />
      {helperText ? <FormHelperText sx={{ mt: 0 }}>{helperText}</FormHelperText> : null}
    </FormControl>
  )
}

export type FormCheckboxProps<T extends FieldValues> = ControlledProps<T> & { label: ReactNode }

/** Checkbox connected to react-hook-form (boolean field). */
export function FormCheckbox<T extends FieldValues>({
  name,
  control,
  label,
}: FormCheckboxProps<T>) {
  const { field, fieldState } = useController({ name, control })
  return (
    <FormControl error={Boolean(fieldState.error)}>
      <FormControlLabel
        label={label}
        control={
          <Checkbox
            name={field.name}
            checked={Boolean(field.value)}
            onChange={(event) => field.onChange(event.target.checked)}
            onBlur={field.onBlur}
            slotProps={{ input: { ref: field.ref } }}
          />
        }
      />
      {fieldState.error ? <FormHelperText>{fieldState.error.message}</FormHelperText> : null}
    </FormControl>
  )
}
