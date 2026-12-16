import { Button, type ButtonProps } from '@mui/material'
import { Link as RouterLink } from 'react-router'

import { isExternalUrl, NEW_TAB } from '@/lib/links'

export type AppButtonProps = ButtonProps & {
  /** Shows a spinner and disables the button while an action runs (MUI's built-in loading). */
  loading?: boolean
  /**
   * Renders the button as a link: an in-app path navigates in place, a full web address opens in a
   * new tab (like `AppLink`).
   */
  to?: string
}

/** The app's button. Styling comes from the theme (`MuiButton`). */
export function AppButton({
  loading = false,
  loadingPosition,
  startIcon,
  to,
  ...rest
}: AppButtonProps) {
  const shared = {
    loading,
    // The spinner replaces the start icon when there is one; otherwise it sits in the centre.
    loadingPosition: loadingPosition ?? (startIcon ? 'start' : 'center'),
    startIcon,
    'aria-busy': loading || undefined,
  } as const
  if (to !== undefined && isExternalUrl(to)) {
    return <Button href={to} {...NEW_TAB} {...shared} {...rest} />
  }
  if (to !== undefined) return <Button component={RouterLink} to={to} {...shared} {...rest} />
  return <Button {...shared} {...rest} />
}
