import { IconButton, Tooltip, type IconButtonProps } from '@mui/material'

export type AppIconButtonProps = IconButtonProps & {
  /** Required: icon-only buttons need an accessible name. Also shown as a tooltip. */
  'aria-label': string
  /** Hide the tooltip (e.g. when a visible label sits next to the button). */
  hideTooltip?: boolean
}

export function AppIconButton({ hideTooltip = false, ...rest }: AppIconButtonProps) {
  const button = <IconButton {...rest} />
  if (hideTooltip || rest.disabled) return button
  return <Tooltip title={rest['aria-label']}>{button}</Tooltip>
}
