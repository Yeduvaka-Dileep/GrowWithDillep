/** Raw design tokens. The only place (with the rest of src/theme) where literal colours and sizes live. */

export const fontFamily =
  '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

export const radius = {
  base: 10,
  card: 16,
  pill: 999,
} as const

/** Page and surface colours per mode. Brand colours are adjusted against these for contrast. */
export const surfaces = {
  light: { default: '#f5f7fb', paper: '#ffffff', divider: 'rgba(15, 23, 42, 0.12)' },
  dark: { default: '#0b1020', paper: '#121a2e', divider: 'rgba(255, 255, 255, 0.12)' },
} as const

/** WCAG 2.2 AA contrast for normal text. */
export const CONTRAST_AA = 4.5

/** Each social network's own colour, for its icon (they are logos, so they do not follow the brand preset). */
export const socialColors = {
  instagram: '#e1306c',
  youtube: '#ff0000',
  telegram: '#229ed9',
  whatsapp: '#25d366',
  facebook: '#1877f2',
} as const
