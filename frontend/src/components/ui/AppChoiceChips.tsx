import CheckIcon from '@mui/icons-material/Check'
import { Chip, Stack, type StackProps } from '@mui/material'

export type AppChoiceOption = { value: string; label: string }

export type AppChoiceChipsProps = Omit<StackProps, 'onChange'> & {
  options: readonly AppChoiceOption[]
  /** Selected values. */
  value: readonly string[]
  onChange: (value: string[]) => void
  /** Names the group for screen readers. */
  'aria-label': string
  /** Allow only one choice (behaves like radio chips). */
  single?: boolean
  disabled?: boolean
}

/**
 * A wrapping row of toggle chips: pick one or more options ("What are you preparing for?").
 * Each chip is a toggle button (`aria-pressed`), so it works with the keyboard and screen readers.
 */
export function AppChoiceChips({
  options,
  value,
  onChange,
  single = false,
  disabled = false,
  ...rest
}: AppChoiceChipsProps) {
  const toggle = (option: string) => {
    if (single) return onChange(value.includes(option) ? [] : [option])
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option])
  }
  return (
    <Stack
      role="group"
      direction="row"
      {...rest}
      sx={[{ flexWrap: 'wrap', gap: 1 }, ...(Array.isArray(rest.sx) ? rest.sx : [rest.sx])]}
    >
      {options.map((option) => {
        const isSelected = value.includes(option.value)
        return (
          <Chip
            key={option.value}
            label={option.label}
            clickable
            disabled={disabled}
            color={isSelected ? 'primary' : 'default'}
            variant={isSelected ? 'filled' : 'outlined'}
            icon={isSelected ? <CheckIcon /> : undefined}
            aria-pressed={isSelected}
            onClick={() => toggle(option.value)}
            sx={{ minHeight: 40, borderRadius: 5, px: 0.5 }}
          />
        )
      })}
    </Stack>
  )
}
