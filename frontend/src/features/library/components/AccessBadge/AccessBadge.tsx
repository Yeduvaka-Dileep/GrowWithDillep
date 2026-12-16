import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined'
import TimerOffOutlinedIcon from '@mui/icons-material/TimerOffOutlined'
import type { ReactElement } from 'react'

import { AppChip, type AppChipProps } from '@/components/ui'
import { formatDate, pluralize } from '@/lib/format'

import type { AccessInfo } from '../../types'

type BadgeLook = { label: string; color: AppChipProps['color']; icon: ReactElement }

function lookFor(access: AccessInfo): BadgeLook | null {
  switch (access.state) {
    case 'owned':
      return {
        label: access.expiresAt ? `Owned · until ${formatDate(access.expiresAt)}` : 'Owned',
        color: 'success',
        icon: <CheckCircleOutlinedIcon />,
      }
    case 'expiring':
      return {
        label:
          access.daysLeft !== undefined && access.daysLeft <= 1
            ? 'Last day of access'
            : `Expires in ${pluralize(access.daysLeft ?? 0, 'day')}`,
        color: 'warning',
        icon: <HourglassBottomOutlinedIcon />,
      }
    case 'expired':
      return { label: 'Expired', color: 'error', icon: <TimerOffOutlinedIcon /> }
    case 'locked':
    case 'login_required':
      return { label: 'Paid', color: 'default', icon: <LockOutlinedIcon /> }
    case 'public':
      return { label: 'Free', color: 'info', icon: <LockOpenOutlinedIcon /> }
    case 'members':
      return { label: 'Free for members', color: 'info', icon: <LockOpenOutlinedIcon /> }
    case 'preview':
      return { label: 'Free preview', color: 'info', icon: <LockOpenOutlinedIcon /> }
    case 'admin':
      return { label: 'Admin access', color: 'secondary', icon: <LockOpenOutlinedIcon /> }
    case 'hidden':
      return null
  }
}

export type AccessBadgeProps = {
  access: AccessInfo | undefined
  size?: 'small' | 'medium'
}

/** 🔒 / ✅ / ⏳ badge for a resource. Text, not just colour, carries the meaning (WCAG 1.4.1). */
export function AccessBadge({ access, size = 'small' }: AccessBadgeProps) {
  if (!access) return null
  const look = lookFor(access)
  if (!look) return null
  return (
    <AppChip
      size={size}
      variant="outlined"
      color={look.color}
      icon={look.icon}
      label={look.label}
    />
  )
}
