import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { MediaAsset } from '../types'

/** Uploaded files from `/bootstrap` (`admin.media`, newest first). Files are uploaded where they are used
 * (lessons, covers, prompts, site images) and images can be reused from the image picker. */
export type MediaState = { items: MediaAsset[] }

const fromServer = (data: ServerData | null): MediaState => ({
  items: (data?.admin?.media as MediaAsset[] | undefined) ?? [],
})

export const mediaSlice = createSlice({
  name: 'media',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectMedia: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof mediaSlice> {}
}

const injected = mediaSlice.injectInto(rootReducer)

export const { selectMedia } = injected.selectors
