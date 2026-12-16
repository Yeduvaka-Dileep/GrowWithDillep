import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined'

import { AppIconButton, useColorScheme } from '@/components/ui'

/** Switches between light and dark mode. The choice is remembered by MUI (localStorage). */
export function ModeToggle() {
  const { mode, systemMode, setMode } = useColorScheme()
  // Before the first render `mode` is undefined; render nothing to avoid a flash of the wrong icon.
  if (!mode) return null
  const resolved = mode === 'system' ? systemMode : mode
  const isDark = resolved === 'dark'
  return (
    <AppIconButton
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setMode(isDark ? 'light' : 'dark')}
      data-guest-ok
      color="inherit"
    >
      {isDark ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
    </AppIconButton>
  )
}
