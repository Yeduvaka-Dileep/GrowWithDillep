import { AppSelect, AppText, Grid, Stack } from '@/components/ui'
import type { FooterSettings, NavLink, SocialPlatform } from '@/features/cms'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { MAX_SOCIAL_LINKS } from '../../siteRules'
import { saveFooter } from '../../store/commands/siteCommands'
import { ItemListEditor } from './fields/ItemListEditor'
import { LinkFields } from './fields/LinkFields'
import { withIds, withoutIds } from './fields/withIds'
import { Text } from './homepage/Text'
import { SettingsCard } from './SettingsCard'

const PLATFORMS: readonly { value: SocialPlatform; label: string }[] = [
  { value: 'youtube', label: 'YouTube' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'whatsapp', label: 'WhatsApp (channel or group)' },
  { value: 'pinterest', label: 'Pinterest' },
  { value: 'reddit', label: 'Reddit' },
  { value: 'github', label: 'GitHub' },
  { value: 'website', label: 'Website or other' },
]

type Draft = Omit<FooterSettings, 'columns' | 'social'> & {
  columns: { id: string; title: string; links: (NavLink & { id: string })[] }[]
  social: (FooterSettings['social'][number] & { id: string })[]
}

const toDraft = (f: FooterSettings): Draft => ({
  ...f,
  columns: withIds(f.columns).map((c) => ({ ...c, links: withIds(c.links) })),
  social: withIds(f.social),
})
const fromDraft = (d: Draft): FooterSettings => ({
  ...d,
  columns: withoutIds(d.columns.map((c) => ({ ...c, links: withoutIds(c.links) }))),
  social: withoutIds(d.social),
})

/** About text, contact details (email, phone, WhatsApp, address), link columns and social profiles. */
export function FooterForm({ footer }: { footer: FooterSettings }) {
  const form = useSyncedDraft(footer, toDraft, fromDraft)
  const { draft, setDraft } = form
  const save = useAdminCommand(saveFooter, 'Footer saved.')
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  return (
    <SettingsCard
      title="Footer and contact"
      description="Shown at the bottom of every page. Learners tap the phone and WhatsApp links to reach you."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save
          .mutateAsync({ footer: form.value })
          .then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack spacing={3}>
        <Text
          label="About (one or two sentences)"
          multiline
          value={draft.about}
          onText={(about) => set({ about })}
          max={300}
        />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Text
              label="Contact email"
              type="email"
              value={draft.contactEmail}
              onText={(contactEmail) => set({ contactEmail })}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Text
              label="Phone"
              type="tel"
              value={draft.phone}
              onText={(phone) => set({ phone })}
              max={20}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Text
              label="WhatsApp number (with +91)"
              type="tel"
              value={draft.whatsapp}
              onText={(whatsapp) => set({ whatsapp })}
              max={20}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Text
              label="Address or city"
              value={draft.address}
              onText={(address) => set({ address })}
              max={120}
            />
          </Grid>
        </Grid>
        <div>
          <AppText variant="subtitle2" sx={{ mb: 1 }}>
            Social profiles (up to {MAX_SOCIAL_LINKS})
          </AppText>
          <ItemListEditor
            noun="profile"
            max={MAX_SOCIAL_LINKS}
            items={draft.social}
            onChange={(social) => set({ social })}
            create={() => withIds([{ platform: 'youtube' as SocialPlatform, url: 'https://' }])[0]!}
            title={(link) => PLATFORMS.find((p) => p.value === link.platform)?.label ?? ''}
            renderItem={(link, update) => (
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <AppSelect<SocialPlatform>
                  size="small"
                  label="Platform"
                  value={link.platform}
                  options={PLATFORMS}
                  onChange={(platform) => update({ platform })}
                  sx={{ minWidth: 160 }}
                />
                <Text
                  label="Profile address (https://…)"
                  value={link.url}
                  onText={(url) => update({ url })}
                />
              </Stack>
            )}
          />
        </div>
        <div>
          <AppText variant="subtitle2" sx={{ mb: 1 }}>
            Link columns
          </AppText>
          <ItemListEditor
            noun="column"
            max={4}
            items={draft.columns}
            onChange={(columns) => set({ columns })}
            create={() => ({ id: `col_${Date.now().toString(36)}`, title: '', links: [] })}
            title={(column) => column.title}
            renderItem={(column, update) => (
              <Stack spacing={1.5}>
                <Text
                  label="Column title"
                  value={column.title}
                  onText={(title) => update({ title })}
                  max={40}
                />
                <ItemListEditor
                  noun="link"
                  max={8}
                  items={column.links}
                  onChange={(links) => update({ links })}
                  create={() => withIds([{ label: '', to: '/' }])[0]!}
                  title={(link) => link.label}
                  renderItem={(link, updateLink) => (
                    <LinkFields label="Link" value={link} onChange={(next) => updateLink(next)} />
                  )}
                />
              </Stack>
            )}
          />
        </div>
      </Stack>
    </SettingsCard>
  )
}
