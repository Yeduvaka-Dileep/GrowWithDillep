import ClearAllIcon from '@mui/icons-material/ClearAll'
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined'
import { useState } from 'react'

import {
  AppBadge,
  AppButton,
  AppIconButton,
  AppMenu,
  AppText,
  Box,
  Divider,
  Stack,
} from '@/components/ui'

import { useNotifications } from '../hooks/useNotifications'
import { NotificationList } from './NotificationList'

/** Header bell for signed-in learners: unread count, every notification, mark all read, clear all. */
export function NotificationBell() {
  const { items, unreadCount, markRead, markAllRead, clearAll } = useNotifications()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
  return (
    <>
      <AppIconButton
        aria-label={label}
        aria-haspopup="true"
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        <AppBadge badgeContent={unreadCount} color="error" max={9}>
          <NotificationsNoneOutlinedIcon />
        </AppBadge>
      </AppIconButton>
      <AppMenu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={close}
        slotProps={{
          paper: { sx: { width: 380, maxWidth: 'calc(100vw - 16px)' } },
          list: { 'aria-label': 'Notifications' },
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Stack
          direction="row"
          sx={{ px: 2, py: 1, alignItems: 'center', justifyContent: 'space-between' }}
        >
          <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
            Notifications
          </AppText>
          <Stack direction="row" spacing={0.5}>
            <AppButton size="small" disabled={unreadCount === 0} onClick={markAllRead}>
              Mark all as read
            </AppButton>
            <AppButton
              size="small"
              color="error"
              startIcon={<ClearAllIcon />}
              disabled={items.length === 0}
              onClick={clearAll}
            >
              Clear all
            </AppButton>
          </Stack>
        </Stack>
        <Divider />
        <Box sx={{ maxHeight: 480, overflowY: 'auto', p: 0.5 }}>
          {items.length === 0 ? (
            <AppText color="text.secondary" sx={{ p: 2 }}>
              You are all caught up.
            </AppText>
          ) : (
            <NotificationList
              dense
              items={items}
              onOpen={(item) => {
                markRead([item.id])
                close()
              }}
            />
          )}
        </Box>
      </AppMenu>
    </>
  )
}
