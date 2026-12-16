import { AppTextField, type AppTextFieldProps } from '@/components/ui'

/** A small full-width text field that reports plain strings (keeps the editors short). */
export function Text({
  value,
  onText,
  max = 200,
  ...rest
}: Omit<AppTextFieldProps, 'onChange' | 'value'> & {
  value: string
  onText: (value: string) => void
  max?: number
}) {
  return (
    <AppTextField
      size="small"
      fullWidth
      value={value}
      onChange={(event) => onText(event.target.value)}
      slotProps={{ htmlInput: { maxLength: max } }}
      {...rest}
    />
  )
}
