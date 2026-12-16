import SearchIcon from '@mui/icons-material/Search'
import {
  Checkbox,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Switch,
  TextField,
  type CheckboxProps,
  type SwitchProps,
  type TextFieldProps,
} from '@mui/material'
import type { ReactNode } from 'react'

export type AppTextFieldProps = TextFieldProps

/** Text input. Full width by default (theme). Use `FormTextField` inside react-hook-form forms. */
export function AppTextField(props: AppTextFieldProps) {
  return <TextField {...props} />
}

export type AppSearchFieldProps = Omit<TextFieldProps, 'type' | 'onChange' | 'value'> & {
  value: string
  onChange: (value: string) => void
}

/** Search input with an icon. Debounce at the call site with `useDebounce`. */
export function AppSearchField({ value, onChange, slotProps, ...rest }: AppSearchFieldProps) {
  return (
    <TextField
      type="search"
      size="small"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{
        ...slotProps,
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        },
      }}
      {...rest}
    />
  )
}

export type AppSelectOption<V extends string = string> = {
  value: V
  label: string
  disabled?: boolean
}

export type AppSelectProps<V extends string = string> = Omit<
  TextFieldProps,
  'select' | 'onChange' | 'value'
> & {
  value: V
  options: readonly AppSelectOption<V>[]
  onChange: (value: V) => void
}

/** A labelled select built on TextField (same label/helper text as other inputs). */
export function AppSelect<V extends string = string>({
  value,
  options,
  onChange,
  ...rest
}: AppSelectProps<V>) {
  return (
    <TextField
      select
      value={value}
      onChange={(event) => onChange(event.target.value as V)}
      {...rest}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  )
}

export type AppCheckboxProps = CheckboxProps & { label: ReactNode }

/** Checkbox with a clickable label. */
export function AppCheckbox({ label, ...rest }: AppCheckboxProps) {
  return <FormControlLabel control={<Checkbox {...rest} />} label={label} />
}

export type AppSwitchProps = SwitchProps & { label: ReactNode }

/** On/off switch with a clickable label. */
export function AppSwitch({ label, ...rest }: AppSwitchProps) {
  return <FormControlLabel control={<Switch {...rest} />} label={label} />
}
