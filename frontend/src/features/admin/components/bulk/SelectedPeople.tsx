import { AppButton, AppChip, AppText, Stack } from '@/components/ui'
import type { Account } from '@/features/auth'
import { pluralize } from '@/lib/format'

const SHOWN = 12

export type SelectedPeopleProps = {
  people: readonly Account[]
  onRemove: (id: string) => void
  onClear: () => void
  onSaveGroup: () => void
}

/** The chosen people as removable chips, with "Save as group". */
export function SelectedPeople({ people, onRemove, onClear, onSaveGroup }: SelectedPeopleProps) {
  return (
    <Stack spacing={1}>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <AppText variant="subtitle2" sx={{ flexGrow: 1 }} aria-live="polite">
          {people.length
            ? pluralize(people.length, 'person', 'people') + ' chosen'
            : 'Nobody chosen yet'}
        </AppText>
        {people.length ? (
          <>
            <AppButton size="small" onClick={onSaveGroup}>
              Save as group
            </AppButton>
            <AppButton size="small" onClick={onClear}>
              Clear
            </AppButton>
          </>
        ) : null}
      </Stack>
      {people.length ? (
        <Stack direction="row" sx={{ gap: 0.75, flexWrap: 'wrap' }}>
          {people.slice(0, SHOWN).map((p) => (
            <AppChip
              key={p.id}
              size="small"
              label={p.status === 'blocked' ? `${p.name} (restricted)` : p.name}
              onDelete={() => onRemove(p.id)}
            />
          ))}
          {people.length > SHOWN ? (
            <AppChip size="small" variant="outlined" label={`+${people.length - SHOWN} more`} />
          ) : null}
        </Stack>
      ) : null}
    </Stack>
  )
}
