import CloseIcon from '@mui/icons-material/Close'
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  IconButton,
  Menu,
  Tooltip,
  useMediaQuery,
  type DialogProps,
  type DrawerProps,
  type MenuProps,
  type TooltipProps,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useId, type ReactNode } from 'react'

export type AppDialogProps = Omit<DialogProps, 'title' | 'onClose'> & {
  title: ReactNode
  onClose: () => void
  /** Buttons shown at the bottom. */
  actions?: ReactNode
}

/** Dialog with a title, a close button and actions. Full screen on phones. */
export function AppDialog({ title, onClose, actions, children, ...rest }: AppDialogProps) {
  const theme = useTheme()
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'))
  const titleId = useId()
  return (
    <Dialog
      fullScreen={isPhone}
      fullWidth
      maxWidth="sm"
      onClose={onClose}
      aria-labelledby={titleId}
      {...rest}
    >
      <DialogTitle id={titleId} sx={{ pr: 7 }}>
        {title}
      </DialogTitle>
      <IconButton
        aria-label="Close"
        onClick={onClose}
        sx={{ position: 'absolute', right: 8, top: 8 }}
      >
        <CloseIcon />
      </IconButton>
      <DialogContent dividers>{children}</DialogContent>
      {actions ? <DialogActions>{actions}</DialogActions> : null}
    </Dialog>
  )
}

export type AppDrawerProps = DrawerProps

/** Side panel (mobile navigation, filters). */
export function AppDrawer(props: AppDrawerProps) {
  return <Drawer {...props} />
}

export type AppMenuProps = MenuProps

/** Dropdown menu anchored to an element. Use `MenuItem` children. */
export function AppMenu(props: AppMenuProps) {
  return <Menu {...props} />
}

export type AppTooltipProps = TooltipProps

export function AppTooltip(props: AppTooltipProps) {
  return <Tooltip {...props} />
}
