import DownloadForOfflineOutlinedIcon from '@mui/icons-material/DownloadForOfflineOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import VideoLibraryOutlinedIcon from '@mui/icons-material/VideoLibraryOutlined'

export type AccountNavItem = { to: string; label: string; icon: typeof DashboardOutlinedIcon }

/** The learner's own pages. Other features' pages (library, wishlist…) are linked by path only. */
export const ACCOUNT_NAV: readonly AccountNavItem[] = [
  { to: '/account', label: 'Dashboard', icon: DashboardOutlinedIcon },
  { to: '/library', label: 'My Library', icon: VideoLibraryOutlinedIcon },
  { to: '/downloads', label: 'My downloads', icon: DownloadForOfflineOutlinedIcon },
  { to: '/account/wishlist', label: 'Wishlist', icon: FavoriteBorderIcon },
  { to: '/account/orders', label: 'Orders & payments', icon: ReceiptLongOutlinedIcon },
  { to: '/account/refer', label: 'Refer a friend', icon: GroupAddOutlinedIcon },
  { to: '/account/profile', label: 'Profile', icon: PersonOutlinedIcon },
]

/** The nav item for a path: the longest matching prefix ("/account/orders/x" → Orders). */
export function activeNavItem(pathname: string, items: readonly AccountNavItem[] = ACCOUNT_NAV) {
  return [...items]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
}
