import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined'
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined'
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined'
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined'
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined'
import FolderSpecialOutlinedIcon from '@mui/icons-material/FolderSpecialOutlined'
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined'
import RemoveShoppingCartOutlinedIcon from '@mui/icons-material/RemoveShoppingCartOutlined'
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined'
import GroupAddOutlinedIcon from '@mui/icons-material/GroupAddOutlined'
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined'
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined'
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined'
import VideoLibraryOutlinedIcon from '@mui/icons-material/VideoLibraryOutlined'
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined'

import type { Permission } from '@/features/auth'

export type AdminNavItem = {
  label: string
  to: string
  icon: typeof DashboardOutlinedIcon
  /** Hidden for staff without this permission (the route guard checks it too). */
  permission?: Permission
}

export type AdminNavGroup = {
  /** Heading above the links; the first group has none. */
  title: string | null
  items: readonly AdminNavItem[]
}

/** The admin sidebar. Each entry matches a route in `routes.tsx`, with the same permission. */
export const ADMIN_NAV: readonly AdminNavGroup[] = [
  { title: null, items: [{ label: 'Dashboard', to: '/admin', icon: DashboardOutlinedIcon }] },
  {
    title: 'Sales',
    items: [
      {
        label: 'Revenue',
        to: '/admin/revenue',
        icon: InsightsOutlinedIcon,
        permission: 'orders.view',
      },
      {
        label: 'Orders',
        to: '/admin/orders',
        icon: ReceiptLongOutlinedIcon,
        permission: 'orders.view',
      },
      {
        label: 'Offers',
        to: '/admin/offers',
        icon: LocalOfferOutlinedIcon,
        permission: 'products.write',
      },
    ],
  },
  {
    title: 'Catalog',
    items: [
      {
        label: 'Courses',
        to: '/admin/courses',
        icon: VideoLibraryOutlinedIcon,
        permission: 'content.view',
      },
      {
        label: 'Free resources',
        to: '/admin/free-resources',
        icon: FolderSpecialOutlinedIcon,
        permission: 'resources.manage',
      },
      {
        label: 'Prompt studio',
        to: '/admin/prompts',
        icon: AutoAwesomeOutlinedIcon,
        permission: 'content.write',
      },
      {
        label: 'Job notifications',
        to: '/admin/jobs',
        icon: WorkOutlineOutlinedIcon,
        permission: 'site.write',
      },
      {
        label: 'Blog articles',
        to: '/admin/blog',
        icon: ArticleOutlinedIcon,
        permission: 'site.write',
      },
    ],
  },
  {
    title: 'Learners',
    items: [
      {
        label: 'Users & access',
        to: '/admin/users',
        icon: PeopleAltOutlinedIcon,
        permission: 'users.view',
      },
      {
        label: 'Renewals',
        to: '/admin/renewals',
        icon: AutorenewOutlinedIcon,
        permission: 'access.grant',
      },
      {
        label: 'Bulk access',
        to: '/admin/bulk',
        icon: GroupAddOutlinedIcon,
        permission: 'access.grant',
      },
    ],
  },
  {
    title: 'Engagement',
    items: [
      {
        label: 'Notifications',
        to: '/admin/notifications',
        icon: CampaignOutlinedIcon,
        permission: 'site.write',
      },
      {
        label: 'Abandoned carts',
        to: '/admin/carts',
        icon: RemoveShoppingCartOutlinedIcon,
        permission: 'users.view',
      },
      {
        label: 'Reviews',
        to: '/admin/reviews',
        icon: RateReviewOutlinedIcon,
        permission: 'content.write',
      },
      {
        label: 'Exam calendar',
        to: '/admin/careers',
        icon: EventNoteOutlinedIcon,
        permission: 'site.write',
      },
    ],
  },
  {
    title: 'Settings',
    items: [
      {
        label: 'Site settings',
        to: '/admin/site',
        icon: TuneOutlinedIcon,
        permission: 'site.write',
      },
      {
        label: 'Team (co-admins)',
        to: '/admin/team',
        icon: AdminPanelSettingsOutlinedIcon,
        permission: 'admins.manage',
      },
      {
        label: 'Activity log',
        to: '/admin/activity',
        icon: HistoryOutlinedIcon,
        permission: 'admins.manage',
      },
    ],
  },
]
