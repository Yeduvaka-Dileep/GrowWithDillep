import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { useMemo, type ReactNode } from 'react'

import { useSiteConfig } from '@/features/cms'
import { createAppTheme, type BrandSettings } from '@/theme'

const FALLBACK_BRAND: BrandSettings = { preset: 'midnight_blue' }

/**
 * Builds the theme from the admin's brand settings (site config). Light/dark mode is chosen by the
 * user (ModeToggle), defaults to the device setting, and is remembered by MUI.
 */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const brand = useSiteConfig().data?.theme ?? FALLBACK_BRAND
  const theme = useMemo(() => createAppTheme(brand), [brand])
  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  )
}
