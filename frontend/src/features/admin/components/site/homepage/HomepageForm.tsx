import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import { useState } from 'react'

import { AppButton, AppText, Stack } from '@/components/ui'
import { useCategories } from '@/features/catalog'
import { duplicateSection, newSection, type HomeSection } from '@/features/cms'
import { useNow } from '@/hooks'

import { useAdminCommand } from '../../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../../hooks/useSyncedDraft'
import { MAX_SECTIONS } from '../../../siteRules'
import { saveHomepage } from '../../../store/commands/siteCommands'
import { moveItem } from '../moveItem'
import { SettingsCard } from '../SettingsCard'
import { AddBlockMenu } from './AddBlockMenu'
import { hiddenFromNote, scheduleChip } from './blockNotes'
import { BlockRow } from './BlockRow'
import { HomePreviewDialog } from './HomePreviewDialog'

/**
 * The whole homepage: add, edit, duplicate, reorder, hide and delete blocks; target them to goals
 * or audiences; schedule them; preview as any viewer before saving.
 */
export function HomepageForm({ sections }: { sections: HomeSection[] }) {
  const form = useSyncedDraft(sections)
  const { draft: items, setDraft: setItems } = form
  const categories = useCategories().data ?? []
  const now = useNow()
  const [openId, setOpenId] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const save = useAdminCommand(saveHomepage, 'Homepage saved. It is live now.')

  const update = (id: string, patch: Partial<HomeSection>) =>
    setItems((all) => all.map((s) => (s.id === id ? ({ ...s, ...patch } as HomeSection) : s)))
  const insertAfter = (index: number, section: HomeSection) => {
    setItems((all) => [...all.slice(0, index + 1), section, ...all.slice(index + 1)])
    setOpenId(section.id)
  }

  return (
    <SettingsCard
      title="Homepage"
      description="Each viewer sees the blocks meant for them, top to bottom. Put goal-specific heroes first: everyone sees the first hero that fits them."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save.mutateAsync({ sections: items }).then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack direction="row" sx={{ gap: 1, mb: 2, flexWrap: 'wrap' }}>
        <AddBlockMenu
          disabled={items.length >= MAX_SECTIONS}
          onAdd={(type) => insertAfter(items.length - 1, newSection(type))}
        />
        <AppButton startIcon={<VisibilityOutlinedIcon />} onClick={() => setPreviewing(true)}>
          Preview
        </AppButton>
      </Stack>
      {items.length === 0 ? (
        <AppText color="text.secondary">No blocks yet. Add the first one.</AppText>
      ) : null}
      <Stack component="ol" spacing={1.5} sx={{ p: 0, m: 0, listStyle: 'none' }}>
        {items.map((section, index) => (
          <BlockRow
            key={section.id}
            section={section}
            index={index}
            count={items.length}
            note={hiddenFromNote(items, index, categories, now)}
            schedule={scheduleChip(section, now)}
            expanded={openId === section.id}
            onToggle={() => setOpenId((id) => (id === section.id ? null : section.id))}
            onChange={(patch) => update(section.id, patch)}
            onMove={(from, to) => setItems((all) => moveItem(all, from, to))}
            onDuplicate={() => insertAfter(index, duplicateSection(section))}
            onDelete={() => setItems((all) => all.filter((s) => s.id !== section.id))}
          />
        ))}
      </Stack>
      {previewing ? (
        <HomePreviewDialog sections={items} onClose={() => setPreviewing(false)} />
      ) : null}
    </SettingsCard>
  )
}
