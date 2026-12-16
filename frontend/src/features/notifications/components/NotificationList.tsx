import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined'
import EventOutlinedIcon from '@mui/icons-material/EventOutlined'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined'
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined'
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined'
import type { ReactNode } from 'react'

import { AppText, Box, List, ListItemButton, ListItemIcon, ListItemText } from '@/components/ui'
import { useOpenLink } from '@/hooks'

import type { AppNotification, NotificationKind } from '../types'

const ICON: Record<NotificationKind, ReactNode> = {
  access_expiring: <HourglassBottomOutlinedIcon color="warning" />,
  exam: <EventOutlinedIcon color="primary" />,
  wishlist_offer: <FavoriteBorderIcon color="error" />,
  personal_offer: <LocalOfferOutlinedIcon color="success" />,
  cart: <ShoppingCartOutlinedIcon color="action" />,
  broadcast: <CampaignOutlinedIcon color="secondary" />,
}

export type NotificationListProps = {
  items: readonly (AppNotification & { read: boolean })[]
  onOpen: (item: AppNotification) => void
  dense?: boolean
}

/** Notifications with an icon per kind; unread ones are bold with a dot. Tapping opens the link. */
export function NotificationList({ items, onOpen, dense = false }: NotificationListProps) {
  const openLink = useOpenLink()
  return (
    <List dense={dense} disablePadding aria-label="Notifications">
      {items.map((item) => (
        <ListItemButton
          key={item.id}
          onClick={() => {
            onOpen(item)
            if (item.link) openLink(item.link)
          }}
          sx={{ alignItems: 'flex-start', gap: 0.5, borderRadius: 1 }}
        >
          <ListItemIcon sx={{ mt: 0.5, minWidth: 40 }} aria-hidden>
            {ICON[item.kind]}
          </ListItemIcon>
          <ListItemText
            primary={
              <>
                {item.read ? null : (
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: 'primary.main',
                      mr: 1,
                    }}
                  >
                    <AppText component="span" sx={visuallyHidden}>
                      Unread:
                    </AppText>
                  </Box>
                )}
                {item.title}
              </>
            }
            secondary={item.body}
            slotProps={{ primary: { sx: { fontWeight: item.read ? 400 : 700 } } }}
          />
        </ListItemButton>
      ))}
    </List>
  )
}

const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const
