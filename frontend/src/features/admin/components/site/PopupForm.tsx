import { AppSelect, AppSwitch, Grid, Stack } from '@/components/ui'
import type { PromoPopup } from '@/features/cms'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { savePopup } from '../../store/commands/siteCommands'
import { AudienceFields } from './fields/AudienceFields'
import { ImageField } from './fields/ImageField'
import { LinkFields } from './fields/LinkFields'
import { Text } from './homepage/Text'
import { SettingsCard } from './SettingsCard'

/**
 * A pop-up offer (e.g. a first-purchase coupon for visitors). Each person sees it once; changing
 * the heading or code shows the new offer to everyone again.
 */
export function PopupForm({ popup }: { popup: PromoPopup }) {
  const form = useSyncedDraft(popup)
  const { draft: value, setDraft: setValue } = form
  const save = useAdminCommand(savePopup, 'Pop-up offer saved.')
  const set = (patch: Partial<PromoPopup>) => setValue((v) => ({ ...v, ...patch }))
  return (
    <SettingsCard
      title="Pop-up offer"
      description="Opens once per person after a few seconds. Not shown on cart, checkout or login pages. Create the coupon under Offers first."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() =>
        void save
          .mutateAsync({ popup: value, previous: popup })
          .then((outcome) => outcome.ok && form.markSaved())
      }
    >
      <Stack spacing={2}>
        <AppSwitch
          label="Show the pop-up"
          checked={value.enabled}
          onChange={(e) => set({ enabled: e.target.checked })}
        />
        <Text
          label="Heading"
          value={value.heading}
          onText={(heading) => set({ heading })}
          max={80}
        />
        <Text
          label="Text"
          multiline
          value={value.body}
          onText={(body) => set({ body })}
          max={200}
        />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Text
              label="Coupon code (optional)"
              value={value.couponCode}
              onText={(code) => set({ couponCode: code.toUpperCase().replace(/\s/g, '') })}
              max={20}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <AppSelect
              size="small"
              fullWidth
              label="Open after"
              value={String(value.delaySec)}
              options={[3, 5, 8, 15, 30, 60].map((n) => ({
                value: String(n),
                label: `${n} seconds`,
              }))}
              onChange={(v) => set({ delaySec: Number(v) })}
            />
          </Grid>
        </Grid>
        <LinkFields label="Button" value={value.cta} onChange={(cta) => set({ cta })} />
        <ImageField
          label="Picture (optional)"
          value={value.image}
          onChange={(image) => set({ image })}
        />
        <AudienceFields
          value={{ audience: value.audience, startsAt: null, endsAt: null }}
          onChange={(patch) => (patch.audience ? set({ audience: patch.audience }) : undefined)}
          hideSchedule
        />
      </Stack>
    </SettingsCard>
  )
}
