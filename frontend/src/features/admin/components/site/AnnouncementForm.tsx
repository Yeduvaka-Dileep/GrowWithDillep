import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined'
import { AppAlert, AppSwitch, AppText, AppTextField, Grid, Stack } from '@/components/ui'
import type { Announcement } from '@/features/cms'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { saveAnnouncement } from '../../store/commands/siteCommands'
import { SettingsCard } from './SettingsCard'

/** The bar above the site header: on/off, text and an optional link. */
export function AnnouncementForm({ announcement }: { announcement: Announcement }) {
  const form = useSyncedDraft(announcement)
  const { draft: value, setDraft: setValue } = form
  const save = useAdminCommand(saveAnnouncement, (_, { announcement: a }) =>
    a.enabled ? 'Announcement is live.' : 'Announcement turned off.',
  )
  const set = (patch: Partial<Announcement>) => setValue((v) => ({ ...v, ...patch }))
  const link = value.link ?? { label: '', to: '' }
  const setLink = (patch: Partial<typeof link>) => {
    const next = { ...link, ...patch }
    set({ link: next.label || next.to ? next : null })
  }

  return (
    <SettingsCard
      title="Announcement bar"
      description="A short message above the header on every page — offers, exam dates, maintenance."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save
          .mutateAsync({ announcement: value, previous: announcement })
          .then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack spacing={2}>
        <AppSwitch
          label="Show the announcement"
          checked={value.enabled}
          onChange={(event) => set({ enabled: event.target.checked })}
        />
        <AppTextField
          label="Message"
          value={value.message}
          onChange={(event) => set({ message: event.target.value })}
          slotProps={{ htmlInput: { maxLength: 140 } }}
          helperText={`${value.message.length}/140. Changing the text shows it again to people who closed it.`}
        />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 5 }}>
            <AppTextField
              fullWidth
              label="Link text (optional)"
              value={link.label}
              onChange={(event) => setLink({ label: event.target.value })}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 7 }}>
            <AppTextField
              fullWidth
              label="Link goes to"
              placeholder="/courses"
              value={link.to}
              onChange={(event) => setLink({ to: event.target.value })}
            />
          </Grid>
        </Grid>
        <AppText variant="caption" color="text.secondary">
          Preview
        </AppText>
        <AppAlert
          icon={<CampaignOutlinedIcon />}
          severity="info"
          variant={value.enabled ? 'filled' : 'outlined'}
        >
          {value.enabled ? value.message || 'Your message' : 'Hidden — visitors see no bar.'}
          {value.enabled && value.link?.label ? ` · ${value.link.label} →` : ''}
        </AppAlert>
      </Stack>
    </SettingsCard>
  )
}
