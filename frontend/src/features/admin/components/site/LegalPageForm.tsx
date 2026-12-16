import { AppButton, Stack } from '@/components/ui'
import type { LegalPage } from '@/features/cms'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { saveLegalPage } from '../../store/commands/siteCommands'
import { ItemListEditor } from './fields/ItemListEditor'
import { withIds, withoutIds } from './fields/withIds'
import { Text } from './homepage/Text'
import { SettingsCard } from './SettingsCard'

type Draft = { title: string; sections: { id: string; heading: string; body: string }[] }

const toDraft = (page: LegalPage): Draft => ({
  title: page.title,
  sections: withIds(page.sections),
})

/** Terms, privacy or refund policy: title and sections. "Last updated" is set on save. */
export function LegalPageForm({ page }: { page: LegalPage }) {
  const form = useSyncedDraft<LegalPage, Draft>(page, toDraft, (d) => ({
    ...page,
    title: d.title,
    sections: withoutIds(d.sections),
  }))
  const { draft, setDraft } = form
  const save = useAdminCommand(saveLegalPage, `${page.title} saved.`)
  return (
    <SettingsCard
      title={page.title}
      description={`Shown at /legal/${page.slug} and linked from the footer.`}
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save
          .mutateAsync({ page: form.value })
          .then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack spacing={2}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
          <Text
            label="Page title"
            value={draft.title}
            onText={(title) => setDraft((d) => ({ ...d, title }))}
            max={80}
          />
          <AppButton size="small" to={`/legal/${page.slug}`} sx={{ flexShrink: 0 }}>
            View page
          </AppButton>
        </Stack>
        <ItemListEditor
          noun="section"
          max={30}
          items={draft.sections}
          onChange={(sections) => setDraft((d) => ({ ...d, sections }))}
          create={() => ({ id: `sec_${Date.now().toString(36)}`, heading: '', body: '' })}
          title={(s) => s.heading}
          renderItem={(s, update) => (
            <Stack spacing={1.5}>
              <Text
                label="Heading"
                value={s.heading}
                onText={(heading) => update({ heading })}
                max={120}
              />
              <Text
                label="Text"
                multiline
                minRows={3}
                value={s.body}
                onText={(body) => update({ body })}
                max={4000}
              />
            </Stack>
          )}
        />
      </Stack>
    </SettingsCard>
  )
}
