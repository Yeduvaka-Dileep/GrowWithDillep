import type { ReactNode } from 'react'

import { AppButton, AppPaper, AppText, Stack } from '@/components/ui'
import { pluralize } from '@/lib/format'

export type SelectionBarProps = {
  count: number
  noun: [singular: string, plural: string]
  onClear: () => void
  /** Bulk action buttons. */
  children: ReactNode
}

/** Shown above a list while rows are selected: how many, the bulk actions, and "Clear". */
export function SelectionBar({ count, noun, onClear, children }: SelectionBarProps) {
  if (count === 0) return null
  return (
    <AppPaper
      variant="outlined"
      role="region"
      aria-label="Bulk actions"
      sx={{
        position: 'sticky',
        top: (t) => t.spacing(7),
        zIndex: 'appBar',
        mb: 1.5,
        px: 2,
        py: 1,
        borderColor: 'primary.main',
        bgcolor: 'background.paper',
      }}
    >
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <AppText variant="subtitle2" aria-live="polite" sx={{ mr: 1 }}>
          {pluralize(count, ...noun)} selected
        </AppText>
        {children}
        <AppButton size="small" onClick={onClear} sx={{ ml: 'auto' }}>
          Clear
        </AppButton>
      </Stack>
    </AppPaper>
  )
}
