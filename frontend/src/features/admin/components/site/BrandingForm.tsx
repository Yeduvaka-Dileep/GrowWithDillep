import {
  AppText,
  AppTextField,
  Box,
  Grid,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from '@/components/ui'
import type { SiteConfig } from '@/features/cms'
import { THEME_PRESETS, type BrandSettings, type ThemePresetId } from '@/theme'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useSyncedDraft } from '../../hooks/useSyncedDraft'
import { saveBranding } from '../../store/commands/siteCommands'
import { ImageField } from './fields/ImageField'
import { SettingsCard } from './SettingsCard'

const PRESET_IDS = Object.keys(THEME_PRESETS) as Exclude<ThemePresetId, 'custom'>[]

/** Site name, tagline and colour theme. The whole site (and this panel) switches on save. */
export function BrandingForm({ config }: { config: SiteConfig }) {
  const initial = { brand: config.brand, theme: config.theme }
  const form = useSyncedDraft(initial)
  const { draft: value, setDraft: setValue } = form
  const save = useAdminCommand(saveBranding, 'Branding saved. The site uses it now.')
  const setBrand = (patch: Partial<SiteConfig['brand']>) =>
    setValue((v) => ({ ...v, brand: { ...v.brand, ...patch } }))

  return (
    <SettingsCard
      title="Brand and theme"
      description="The name and logo in the header, the browser tab icon, and the colours of the whole site."
      dirty={form.dirty}
      changedElsewhere={form.changedElsewhere}
      saving={save.isPending}
      onReset={form.reset}
      onSave={() => void save.mutateAsync(value).then((outcome) => outcome.ok && form.markSaved())}
    >
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <AppTextField
            fullWidth
            label="Site name"
            value={value.brand.name}
            onChange={(event) => setBrand({ name: event.target.value })}
            slotProps={{ htmlInput: { maxLength: 40 } }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <AppTextField
            fullWidth
            label="Tagline"
            value={value.brand.tagline}
            onChange={(event) => setBrand({ tagline: event.target.value })}
            slotProps={{ htmlInput: { maxLength: 80 } }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ImageField
            label="Logo"
            hint="Shown before the site name in the header. Square or wide, transparent PNG or SVG."
            decorative
            value={value.brand.logo}
            onChange={(logo) => setBrand({ logo })}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ImageField
            label="Browser tab icon"
            hint="Square, at least 64 × 64."
            decorative
            value={value.brand.favicon}
            onChange={(favicon) => setBrand({ favicon })}
          />
        </Grid>
      </Grid>
      <AppText variant="subtitle2" sx={{ mt: 3, mb: 1 }} id="theme-label">
        Colour theme
      </AppText>
      <ToggleButtonGroup
        exclusive
        aria-labelledby="theme-label"
        value={value.theme.preset}
        onChange={(_, preset: ThemePresetId | null) =>
          preset && setValue((v) => ({ ...v, theme: { preset } satisfies BrandSettings }))
        }
        sx={{
          flexWrap: 'wrap',
          gap: 1,
          '& .MuiToggleButtonGroup-grouped': {
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
            m: 0,
          },
        }}
      >
        {PRESET_IDS.map((id) => (
          <ToggleButton key={id} value={id} sx={{ textTransform: 'none', gap: 1, px: 1.5 }}>
            <Stack direction="row" aria-hidden sx={{ gap: 0.25 }}>
              {[THEME_PRESETS[id].primary, THEME_PRESETS[id].secondary].map((color) => (
                <Box
                  key={color}
                  sx={{
                    width: (t) => t.spacing(1.5),
                    height: (t) => t.spacing(1.5),
                    borderRadius: '50%',
                    bgcolor: color,
                  }}
                />
              ))}
            </Stack>
            {THEME_PRESETS[id].label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </SettingsCard>
  )
}
