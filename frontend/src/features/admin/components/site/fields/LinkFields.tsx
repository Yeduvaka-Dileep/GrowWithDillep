import { AppTextField, Stack } from '@/components/ui'
import type { NavLink } from '@/features/cms'

import { isLinkTarget } from '../../../siteRules'

/** A button's label and where it goes (site path or https address). */
export function LinkFields({
  label,
  value,
  onChange,
}: {
  label: string
  value: NavLink
  onChange: (value: NavLink) => void
}) {
  const badTarget = value.to.trim() !== '' && !isLinkTarget(value.to.trim())
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
      <AppTextField
        size="small"
        fullWidth
        label={`${label} text`}
        value={value.label}
        error={!value.label.trim()}
        onChange={(event) => onChange({ ...value, label: event.target.value })}
        slotProps={{ htmlInput: { maxLength: 40 } }}
      />
      <AppTextField
        size="small"
        fullWidth
        label={`${label} goes to`}
        placeholder="/courses"
        value={value.to}
        error={badTarget}
        helperText={badTarget ? 'A site path like /courses or https://…' : undefined}
        onChange={(event) => onChange({ ...value, to: event.target.value })}
      />
    </Stack>
  )
}
