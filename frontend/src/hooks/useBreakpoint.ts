import { useMediaQuery, useTheme } from '@/components/ui'

/**
 * Screen-size flags from the theme breakpoints. Prefer responsive `sx` values for layout;
 * use this only when the component tree itself must differ (e.g. drawer vs. inline menu).
 */
export function useBreakpoint() {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'))
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  /** `lg` and up: room for a long inline menu (the site header switches to a drawer below it). */
  const isWide = useMediaQuery(theme.breakpoints.up('lg'))
  return { isMobile, isTablet, isDesktop, isWide }
}
