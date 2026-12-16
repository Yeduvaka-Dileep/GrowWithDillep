import { useCallback, useMemo } from 'react'

import { api } from '@/api/http'
import { useAuth } from '@/features/auth'
import { useNow } from '@/hooks'
import { useAppDispatch, useAppSelector } from '@/store'

import {
  notificationStateSaved,
  selectClearedIds,
  selectReadIds,
} from '../store/notificationsSlice'
import type { AppNotification } from '../types'
import { buildNotifications } from '../utils'
import { useNotificationInput } from './useNotificationInput'

const NONE: string[] = []

/** The signed-in learner's notifications with read state; empty for visitors. */
export function useNotifications() {
  const now = useNow()
  const input = useNotificationInput(now)
  const { user } = useAuth()
  const readIds = useAppSelector(selectReadIds)[user?.id ?? ''] ?? NONE
  const clearedIds = useAppSelector(selectClearedIds)[user?.id ?? ''] ?? NONE
  const dispatch = useAppDispatch()

  /** `POST /me/notifications/read|clear`; the server answers with both lists. */
  const save = useCallback(
    (kind: 'read' | 'clear', ids: string[]) => {
      if (!user || ids.length === 0) return
      const userId = user.id
      api
        .post<{ read: string[]; cleared: string[] }>(`/me/notifications/${kind}`, { ids })
        .then((lists) => dispatch(notificationStateSaved({ userId, ...lists })))
        .catch(() => undefined)
    },
    [dispatch, user],
  )

  const items = useMemo<(AppNotification & { read: boolean })[]>(
    () =>
      input
        ? buildNotifications(input, now)
            .filter((n) => !clearedIds.includes(n.id))
            .map((n) => ({ ...n, read: readIds.includes(n.id) }))
        : [],
    [input, now, readIds, clearedIds],
  )
  const markRead = useCallback((ids: string[]) => save('read', ids), [save])
  return {
    items,
    unreadCount: items.filter((n) => !n.read).length,
    markRead,
    markAllRead: () => markRead(items.filter((n) => !n.read).map((n) => n.id)),
    clearAll: () =>
      save(
        'clear',
        items.map((n) => n.id),
      ),
  }
}
