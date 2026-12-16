import { getContrastRatio } from '@mui/material/styles'
import { describe, expect, it } from 'vitest'

import { ensureContrast } from './contrast'
import { THEME_PRESETS } from './presets'
import { CONTRAST_AA, surfaces } from './tokens'

describe('ensureContrast', () => {
  it('darkens a light brand colour on a white surface until AA', () => {
    const adjusted = ensureContrast('#fcc419', surfaces.light.paper)
    expect(getContrastRatio(adjusted, surfaces.light.paper)).toBeGreaterThanOrEqual(CONTRAST_AA)
  })

  it('lightens a dark brand colour on a dark surface until AA', () => {
    const adjusted = ensureContrast('#1e3a8a', surfaces.dark.paper)
    expect(getContrastRatio(adjusted, surfaces.dark.paper)).toBeGreaterThanOrEqual(CONTRAST_AA)
  })

  it('makes every preset readable in both modes', () => {
    for (const preset of Object.values(THEME_PRESETS)) {
      for (const mode of ['light', 'dark'] as const) {
        const background = surfaces[mode].paper
        const adjusted = ensureContrast(preset.primary, background)
        expect(getContrastRatio(adjusted, background)).toBeGreaterThanOrEqual(CONTRAST_AA)
      }
    }
  })
})
