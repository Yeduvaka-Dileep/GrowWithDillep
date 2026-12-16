import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'

import { AppButton, AppIconButton, AppSelect, AppSwitch, AppText, Stack } from '@/components/ui'
import { HERO_ICON_OPTIONS, type HeroIcon, type HeroSection } from '@/features/cms'

import { ImageField } from '../fields/ImageField'
import { LinkFields } from '../fields/LinkFields'
import { Text } from './Text'

const MAX_STATS = 6

function IconPick({
  label,
  value,
  onPick,
}: {
  label: string
  value: HeroIcon
  onPick: (icon: HeroIcon) => void
}) {
  return (
    <AppSelect<HeroIcon>
      size="small"
      label={label}
      value={value}
      options={HERO_ICON_OPTIONS}
      onChange={onPick}
      sx={{ minWidth: 180 }}
    />
  )
}

export function HeroEditor({
  section,
  onChange,
}: {
  section: HeroSection
  onChange: (patch: Partial<HeroSection>) => void
}) {
  const setStat = (index: number, patch: Partial<HeroSection['stats'][number]>) =>
    onChange({ stats: section.stats.map((s, i) => (i === index ? { ...s, ...patch } : s)) })
  return (
    <Stack spacing={2}>
      <Text
        label="Small text above the heading"
        value={section.eyebrow}
        onText={(eyebrow) => onChange({ eyebrow })}
        max={60}
      />
      <Text
        label="Second line of the heading, in the brand colour (optional)"
        value={section.highlight}
        onText={(highlight) => onChange({ highlight })}
        max={60}
      />
      <Text
        label="Sub-heading"
        multiline
        value={section.subheading}
        onText={(subheading) => onChange({ subheading })}
        max={300}
      />
      <LinkFields
        label="Main button"
        value={section.primaryCta}
        onChange={(primaryCta) => onChange({ primaryCta })}
      />
      <IconPick
        label="Main button icon"
        value={section.primaryIcon}
        onPick={(primaryIcon) => onChange({ primaryIcon })}
      />
      <AppSwitch
        label="Second button"
        checked={section.secondaryCta !== null}
        onChange={(event) =>
          onChange({
            secondaryCta: event.target.checked ? { label: 'Learn more', to: '/courses' } : null,
          })
        }
      />
      {section.secondaryCta ? (
        <LinkFields
          label="Second button"
          value={section.secondaryCta}
          onChange={(secondaryCta) => onChange({ secondaryCta })}
        />
      ) : null}
      {section.secondaryCta ? (
        <IconPick
          label="Second button icon"
          value={section.secondaryIcon}
          onPick={(secondaryIcon) => onChange({ secondaryIcon })}
        />
      ) : null}
      <ImageField
        label="Picture"
        hint="Beside the text on computers, above it on phones, on a brand-colour shape. A portrait cut-out (PNG with a transparent background), at least 900 px tall, looks best."
        value={section.image}
        onChange={(image) => onChange({ image })}
      />
      <div>
        <AppText variant="subtitle2" sx={{ mb: 1 }}>
          Numbers in the card at the bottom (up to 6), e.g. followers per social network
        </AppText>
        <Stack spacing={1}>
          {section.stats.map((stat, i) => (
            <Stack
              key={i}
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ alignItems: { sm: 'center' } }}
            >
              <IconPick label="Icon" value={stat.icon} onPick={(icon) => setStat(i, { icon })} />
              <Text
                label="Value"
                value={stat.value}
                onText={(value) => setStat(i, { value })}
                max={20}
              />
              <Text
                label="Label"
                value={stat.label}
                onText={(label) => setStat(i, { label })}
                max={40}
              />
              <AppIconButton
                size="small"
                aria-label={`Delete number ${i + 1}`}
                onClick={() => onChange({ stats: section.stats.filter((_, j) => j !== i) })}
              >
                <DeleteOutlineIcon fontSize="small" />
              </AppIconButton>
            </Stack>
          ))}
          <AppButton
            size="small"
            startIcon={<AddIcon />}
            disabled={section.stats.length >= MAX_STATS}
            onClick={() =>
              onChange({
                stats: [...section.stats, { value: '100+', label: 'Label', icon: 'none' }],
              })
            }
            sx={{ alignSelf: 'flex-start' }}
          >
            Add number
          </AppButton>
        </Stack>
      </div>
    </Stack>
  )
}
