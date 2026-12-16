import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { SavedDownload } from '../types'

/**
 * Lessons the learner saved to their account (`/bootstrap` → `me.downloads`, `/me/downloads`).
 * Only references are kept (course + lesson); the content is served by the protected viewer, and
 * only while the learner's access lasts.
 */
export type DownloadsState = { items: SavedDownload[] }

const fromServer = (data: ServerData | null): DownloadsState => ({
  items: (data?.me?.downloads as SavedDownload[] | undefined) ?? [],
})

export const downloadsSlice = createSlice({
  name: 'downloads',
  initialState: () => fromServer(latestServerData()),
  reducers: {
    /** The server saved it (`POST /me/downloads`). */
    downloadSaved: (state, action: PayloadAction<SavedDownload>) => {
      if (state.items.some((d) => d.id === action.payload.id)) return
      state.items.unshift(action.payload)
    },
    /** The server removed it (`DELETE /me/downloads/:id`). */
    downloadRemoved: (state, action: PayloadAction<{ id: string }>) => {
      state.items = state.items.filter((d) => d.id !== action.payload.id)
    },
  },
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectDownloads: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof downloadsSlice> {}
}

const injected = downloadsSlice.injectInto(rootReducer)

export const { selectDownloads } = injected.selectors
export const { downloadSaved, downloadRemoved } = downloadsSlice.actions
