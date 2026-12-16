import { AppText, Box, Stack } from '@/components/ui'
import type { SeoSettings } from '@/features/cms'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { saveSeo } from '../../store/commands/siteCommands'
import { ImageField } from './fields/ImageField'
import { Text } from './homepage/Text'
import { SettingsCard } from './SettingsCard'

/** How the site appears in Google and when shared on WhatsApp, Telegram or social media. */
export function SeoForm({ seo }: { seo: SeoSettings }) {
  const form = useSyncedDraft(seo)
  const { draft: value, setDraft: setValue } = form
  const save = useAdminCommand(saveSeo, 'Search and sharing settings saved.')
  return (
    <SettingsCard
      title="Search and sharing"
      description="The homepage title and description in Google, and the picture shown when someone shares your link."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save.mutateAsync({ seo: value }).then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack spacing={2}>
        <Text
          label="Page title"
          value={value.title}
          onText={(title) => setValue((v) => ({ ...v, title }))}
          max={70}
          helperText={`${value.title.length}/70 — put your main exam keywords first`}
        />
        <Text
          label="Description"
          multiline
          minRows={2}
          value={value.description}
          onText={(description) => setValue((v) => ({ ...v, description }))}
          max={160}
          helperText={`${value.description.length}/160`}
        />
        <ImageField
          label="Share picture"
          hint="1200 × 630. Shown in WhatsApp, Telegram and social media link previews."
          value={value.shareImage}
          onChange={(shareImage) => setValue((v) => ({ ...v, shareImage }))}
        />
        <div>
          <AppText variant="subtitle2" sx={{ mb: 1 }}>
            Google preview
          </AppText>
          <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
            <AppText color="primary" sx={{ fontSize: '1.1rem' }} noWrap>
              {value.title || 'Page title'}
            </AppText>
            <AppText variant="body2" color="text.secondary">
              {value.description || 'Description'}
            </AppText>
          </Box>
        </div>
      </Stack>
    </SettingsCard>
  )
}
