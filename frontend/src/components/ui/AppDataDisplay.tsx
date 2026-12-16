import {
  Avatar,
  Badge,
  Chip,
  type AvatarProps,
  type BadgeProps,
  type ChipProps,
} from '@mui/material'

import { initials } from '@/lib/format'

export type AppChipProps = ChipProps

export function AppChip(props: AppChipProps) {
  return <Chip {...props} />
}

export type AppBadgeProps = BadgeProps

export function AppBadge(props: AppBadgeProps) {
  return <Badge {...props} />
}

export type AppAvatarProps = AvatarProps & {
  /** Used for the initials when there is no image. */
  name?: string
}

/** Avatar showing the image, or the person's initials. */
export function AppAvatar({ name, children, alt, ...rest }: AppAvatarProps) {
  return (
    <Avatar alt={alt ?? name} {...rest}>
      {children ?? (name ? initials(name) : null)}
    </Avatar>
  )
}
