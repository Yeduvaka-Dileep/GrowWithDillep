import type { PaletteOptions } from '@mui/material/styles'

import { ensureContrastOnAll } from './contrast'
import type { BrandColors } from './presets'
import { CONTRAST_AA, surfaces } from './tokens'

export type SchemeMode = 'light' | 'dark'

/** Builds one colour scheme. Brand colours are contrast-adjusted for this mode's surfaces. */
export function buildPalette(mode: SchemeMode, brand: BrandColors): PaletteOptions {
  const surface = surfaces[mode]
  const backgrounds = [surface.paper, surface.default] as const

  return {
    primary: { main: ensureContrastOnAll(brand.primary, backgrounds) },
    secondary: { main: ensureContrastOnAll(brand.secondary, backgrounds) },
    background: { default: surface.default, paper: surface.paper },
    divider: surface.divider,
    // Button/chip text colour is chosen so it reaches AA contrast on the coloured background.
    contrastThreshold: CONTRAST_AA,
  }
}
