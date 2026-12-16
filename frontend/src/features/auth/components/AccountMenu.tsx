import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import DownloadForOfflineOutlinedIcon from '@mui/icons-material/DownloadForOfflineOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import LogoutIcon from '@mui/icons-material/Logout'
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import VideoLibraryOutlinedIcon from '@mui/icons-material/VideoLibraryOutlined'
import { useState, type MouseEvent } from 'react'
import { useNavigate } from 'react-router'

import {
  AppAvatar,
  AppButton,
  AppIconButton,
  AppMenu,
  AppText,
  Box,
  Divider,
  ListItemIcon,
  MenuItem,
  Stack,
  notify,
} from '@/components/ui'
import { useAppDispatch } from '@/store'

import { useAuth } from '../hooks/useAuth'
import { logout } from '../store/authSlice'

/** Learner pages (owned by the account and library features; only their paths are known here). */
const ACCOUNT_LINKS = [
  { to: '/account', label: 'My dashboard', Icon: DashboardOutlinedIcon },
  { to: '/library', label: 'My Library', Icon: VideoLibraryOutlinedIcon },
  { to: '/downloads', label: 'My downloads', Icon: DownloadForOfflineOutlinedIcon },
  { to: '/account/wishlist', label: 'Wishlist', Icon: FavoriteBorderIcon },
  { to: '/account/orders', label: 'Orders & payments', Icon: ReceiptLongOutlinedIcon },
  { to: '/account/profile', label: 'Profile', Icon: PersonOutlinedIcon },
] as const

export type AccountMenuProps = {
  /** Compact mode hides the sign-up button (small headers). */
  compact?: boolean
}

/** Header account area: log in / sign up, or the user's avatar with a menu. */
export function AccountMenu({ compact = false }: AccountMenuProps) {
  const { user, status, isAdmin } = useAuth()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  if (status === 'unknown') return <Box sx={{ width: 40 }} />

  if (!user) {
    return (
      <Stack direction="row" spacing={1}>
        <AppButton to="/login" color="inherit">
          Log in
        </AppButton>
        {compact ? null : (
          <AppButton to="/register" variant="contained">
            Sign up
          </AppButton>
        )}
      </Stack>
    )
  }

  const close = () => setAnchor(null)
  const go = (path: string) => {
    close()
    navigate(path)
  }
  const handleLogout = async () => {
    close()
    await dispatch(logout())
    notify.info('You have been logged out.')
    navigate('/')
  }

  return (
    <>
      <AppIconButton
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget)}
        hideTooltip
      >
        <AppAvatar
          name={user.name}
          src={user.profile.avatarUrl ?? undefined}
          sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 14 }}
        />
      </AppIconButton>
      <AppMenu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 240, mt: 1 } } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <AppText variant="subtitle2" noWrap>
            {user.name}
          </AppText>
          <AppText variant="body2" color="text.secondary" noWrap>
            {user.email}
          </AppText>
        </Box>
        <Divider />
        {ACCOUNT_LINKS.map(({ to, label, Icon }) => (
          <MenuItem key={to} onClick={() => go(to)}>
            <ListItemIcon>
              <Icon fontSize="small" />
            </ListItemIcon>
            {label}
          </MenuItem>
        ))}
        {isAdmin ? (
          <MenuItem onClick={() => go('/admin')}>
            <ListItemIcon>
              <AdminPanelSettingsOutlinedIcon fontSize="small" />
            </ListItemIcon>
            Admin panel
          </MenuItem>
        ) : null}
        <Divider />
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Log out
        </MenuItem>
      </AppMenu>
    </>
  )
}
