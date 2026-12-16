/** The colour themes the admin can choose from (Admin → Settings → Theme), plus "custom". */
export const THEME_PRESETS = {
  midnight_blue: { label: 'Midnight Blue', primary: '#3b5bdb', secondary: '#7048e8' },
  emerald_growth: { label: 'Emerald Growth', primary: '#0ca678', secondary: '#1c7ed6' },
  royal_indigo: { label: 'Royal Indigo', primary: '#5f3dc4', secondary: '#d6336c' },
  ocean_teal: { label: 'Ocean Teal', primary: '#0c8599', secondary: '#3b5bdb' },
  sunset_orange: { label: 'Sunset Orange', primary: '#e8590c', secondary: '#d6336c' },
  crimson_gold: { label: 'Crimson Gold', primary: '#c92a2a', secondary: '#f08c00' },
  corporate_slate: { label: 'Corporate Slate', primary: '#495057', secondary: '#1c7ed6' },
} as const

export type ThemePresetId = keyof typeof THEME_PRESETS | 'custom'

export type BrandColors = { primary: string; secondary: string }

/** Theme settings as delivered by `/site/config`. */
export type BrandSettings = {
  preset: ThemePresetId
  /** Used only when preset = "custom". */
  custom?: BrandColors
}

const FALLBACK = THEME_PRESETS.midnight_blue

export function resolveBrandColors(brand: BrandSettings): BrandColors {
  if (brand.preset === 'custom') return brand.custom ?? FALLBACK
  const preset = THEME_PRESETS[brand.preset]
  return { primary: preset.primary, secondary: preset.secondary }
}
