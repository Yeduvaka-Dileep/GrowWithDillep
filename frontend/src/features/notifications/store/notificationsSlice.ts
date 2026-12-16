import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { Broadcast } from '../types'

/**
 * The bell's server part, from `/bootstrap` (`me.notifications`): the admin messages that reach the
 * learner, and what they read or cleared (by user). Staff with `site.write` also get every message
 * (`admin.broadcasts`). Computed alerts are rebuilt from live data every time; their ids encode the
 * situation, so a new situation shows again after "Clear all".
 */
export type NotificationsState = {
  broadcasts: Broadcast[]
  allBroadcasts: Broadcast[]
  read: Record<string, string[]>
  cleared: Record<string, string[]>
}

type MeNotifications = { broadcasts: Broadcast[]; read: string[]; cleared: string[] }

const fromServer = (data: ServerData | null): NotificationsState => {
  const userId = data?.me?.userId as string | undefined
  const mine = data?.me?.notifications as MeNotifications | undefined
  return {
    broadcasts: mine?.broadcasts ?? [],
    allBroadcasts: (data?.admin?.broadcasts as Broadcast[] | undefined) ?? [],
    read: userId ? { [userId]: mine?.read ?? [] } : {},
    cleared: userId ? { [userId]: mine?.cleared ?? [] } : {},
  }
}

export const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: () => fromServer(latestServerData()),
  reducers: {
    /** The server's answer after marking read or clearing (the user's whole lists). */
    notificationStateSaved: (
      state,
      action: PayloadAction<{ userId: string; read: string[]; cleared: string[] }>,
    ) => {
      const { userId, read, cleared } = action.payload
      state.read[userId] = read
      state.cleared[userId] = cleared
    },
  },
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectBroadcasts: (state) => state.broadcasts,
    selectAllBroadcasts: (state) => state.allBroadcasts,
    selectReadIds: (state) => state.read,
    selectClearedIds: (state) => state.cleared,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof notificationsSlice> {}
}

const injected = notificationsSlice.injectInto(rootReducer)

export const { selectBroadcasts, selectAllBroadcasts, selectReadIds, selectClearedIds } =
  injected.selectors
export const { notificationStateSaved } = notificationsSlice.actions
