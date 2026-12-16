import type { TypographyVariantsOptions } from '@mui/material/styles'

import { fontFamily } from './tokens'

/** Base sizes are for large screens; `responsiveFontSizes` scales them down on smaller screens. */
export const typography: TypographyVariantsOptions = {
  fontFamily,
  h1: { fontSize: '3rem', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.02em' },
  h2: { fontSize: '2.25rem', fontWeight: 750, lineHeight: 1.15, letterSpacing: '-0.015em' },
  h3: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.2 },
  h4: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.25 },
  h5: { fontSize: '1.25rem', fontWeight: 650, lineHeight: 1.3 },
  h6: { fontSize: '1.0625rem', fontWeight: 650, lineHeight: 1.35 },
  subtitle1: { fontWeight: 600 },
  subtitle2: { fontWeight: 600 },
  body1: { lineHeight: 1.65 },
  body2: { lineHeight: 1.6 },
  button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
  overline: { fontWeight: 700, letterSpacing: '0.12em', lineHeight: 2 },
}
