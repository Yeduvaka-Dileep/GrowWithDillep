/** Public API of the notifications feature (header bell, admin messages). */
export { NotificationBell } from './components/NotificationBell'
export { useNotifications } from './hooks/useNotifications'
export { selectAllBroadcasts } from './store/notificationsSlice'
export type { AppNotification, Broadcast, NotificationKind, Segment } from './types'
export { broadcastReaches, buildNotifications } from './utils'
