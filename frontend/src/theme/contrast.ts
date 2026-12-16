import { darken, getContrastRatio, getLuminance, lighten } from '@mui/material/styles'

import { CONTRAST_AA } from './tokens'

/**
 * Makes `color` readable on `background`: darkens it on light backgrounds and lightens it on dark
 * ones, step by step, until the WCAG contrast `target` is met. Admin-chosen brand colours always
 * go through this, so any custom colour stays accessible in both light and dark mode.
 */
export function ensureContrast(
  color: string,
  background: string,
  target: number = CONTRAST_AA,
): string {
  const backgroundIsLight = getLuminance(background) > 0.5
  let adjusted = color
  for (let step = 0; step < 24 && getContrastRatio(adjusted, background) < target; step += 1) {
    adjusted = backgroundIsLight ? darken(adjusted, 0.08) : lighten(adjusted, 0.08)
  }
  return adjusted
}

/** Applies `ensureContrast` against several backgrounds (e.g. page and card surfaces). */
export function ensureContrastOnAll(color: string, backgrounds: readonly string[]): string {
  return backgrounds.reduce((current, background) => ensureContrast(current, background), color)
}
