import { useMemo, useState } from 'react'

import { AppButton, AppDialog, AppSelect, AppTextField, Box, Stack } from '@/components/ui'
import { useCategories } from '@/features/catalog'
import { HomePreview, type HomeSection, type SiteViewer } from '@/features/cms'
import { useNow } from '@/hooks'

import { fromDateTimeInput, toDateTimeInput } from '../fields/dateTimeInput'

type Who = 'guest' | 'member' | 'customer'

/** Shows the unsaved homepage as a visitor, a member or a customer with a goal, on any date. */
export function HomePreviewDialog({
  sections,
  onClose,
}: {
  sections: HomeSection[]
  onClose: () => void
}) {
  const categories = useCategories().data ?? []
  const now = useNow()
  const [who, setWho] = useState<Who>('guest')
  const [goal, setGoal] = useState('')
  const [at, setAt] = useState<string | null>(null)
  const viewer = useMemo<SiteViewer>(
    () => ({
      isGuest: who === 'guest',
      isCustomer: who === 'customer',
      interests: goal ? [goal] : [],
    }),
    [who, goal],
  )
  return (
    <AppDialog
      open
      onClose={onClose}
      title="Homepage preview (not saved yet)"
      maxWidth="lg"
      actions={<AppButton onClick={onClose}>Close preview</AppButton>}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
        <AppSelect<Who>
          size="small"
          label="Preview as"
          value={who}
          options={[
            { value: 'guest', label: 'Visitor' },
            { value: 'member', label: 'Learner, no purchase' },
            { value: 'customer', label: 'Learner who bought' },
          ]}
          onChange={setWho}
          sx={{ minWidth: 200 }}
        />
        <AppSelect
          size="small"
          label="Preparing for"
          value={goal}
          options={[
            { value: '', label: 'No goal chosen' },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
          onChange={setGoal}
          sx={{ minWidth: 200 }}
        />
        <AppTextField
          size="small"
          type="datetime-local"
          label="On date"
          value={toDateTimeInput(at)}
          onChange={(event) => setAt(fromDateTimeInput(event.target.value))}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Stack>
      <Box
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
        inert
      >
        <HomePreview sections={sections} viewer={viewer} now={at ? Date.parse(at) : now} />
      </Box>
    </AppDialog>
  )
}
