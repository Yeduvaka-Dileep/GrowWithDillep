import { createTheme, responsiveFontSizes } from '@mui/material/styles'

import { components } from './components'
import { buildPalette } from './palette'
import { resolveBrandColors, type BrandSettings } from './presets'
import { radius } from './tokens'
import { typography } from './typography'

/**
 * Builds the single app theme from the admin's brand settings (`/site/config`).
 * Light and dark schemes are both generated; MUI CSS variables switch between them without
 * re-rendering the tree. The active mode is stored by MUI in localStorage.
 */
export function createAppTheme(brand: BrandSettings) {
  const colors = resolveBrandColors(brand)
  const theme = createTheme({
    cssVariables: { colorSchemeSelector: 'class' },
    colorSchemes: {
      light: { palette: buildPalette('light', colors) },
      dark: { palette: buildPalette('dark', colors) },
    },
    typography,
    shape: { borderRadius: radius.base },
    components,
  })
  return responsiveFontSizes(theme)
}
