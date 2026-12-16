import { AppChoiceChips, AppSelect, AppText, AppTextField, Stack } from '@/components/ui'
import { useCategories } from '@/features/catalog'
import type { Audience, AudienceWho } from '@/features/cms'

import { fromDateTimeInput, toDateTimeInput } from './dateTimeInput'

const WHO_OPTIONS: readonly { value: AudienceWho; label: string }[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'guests', label: 'Visitors (not logged in)' },
  { value: 'members', label: 'Logged-in learners' },
  { value: 'customers', label: 'Learners who bought a course' },
  { value: 'non_customers', label: 'People who have not bought yet' },
]

export type AudienceValue = { audience: Audience; startsAt: string | null; endsAt: string | null }

/**
 * Who sees an item and when: audience, goals (e.g. only government-exam aspirants) and an
 * optional show window. Outside the window the item hides by itself.
 */
export function AudienceFields({
  value,
  onChange,
  hideSchedule = false,
}: {
  value: AudienceValue
  onChange: (patch: Partial<AudienceValue>) => void
  /** For items without a show window (the pop-up). */
  hideSchedule?: boolean
}) {
  const categories = useCategories().data ?? []
  return (
    <Stack spacing={1.5}>
      <AppSelect<AudienceWho>
        size="small"
        label="Show to"
        value={value.audience.who}
        options={WHO_OPTIONS}
        onChange={(who) => onChange({ audience: { ...value.audience, who } })}
      />
      <div>
        <AppText variant="body2" sx={{ mb: 0.75 }}>
          Only for learners preparing for (none selected = any goal)
        </AppText>
        <AppChoiceChips
          aria-label="Only for these goals"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          value={value.audience.interests}
          onChange={(interests) => onChange({ audience: { ...value.audience, interests } })}
        />
      </div>
      {hideSchedule ? null : (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <AppTextField
            size="small"
            fullWidth
            type="datetime-local"
            label="Show from (optional)"
            value={toDateTimeInput(value.startsAt)}
            onChange={(event) => onChange({ startsAt: fromDateTimeInput(event.target.value) })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <AppTextField
            size="small"
            fullWidth
            type="datetime-local"
            label="Hide after (optional)"
            value={toDateTimeInput(value.endsAt)}
            onChange={(event) => onChange({ endsAt: fromDateTimeInput(event.target.value) })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      )}
    </Stack>
  )
}
