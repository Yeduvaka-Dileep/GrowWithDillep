import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { UserBatch } from '../types'

/** Saved user groups for bulk access, from `/bootstrap` (`admin.batches`). */
export type BatchesState = { items: UserBatch[] }

const fromServer = (data: ServerData | null): BatchesState => ({
  items: (data?.admin?.batches as UserBatch[] | undefined) ?? [],
})

export const batchesSlice = createSlice({
  name: 'adminBatches',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectBatches: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof batchesSlice> {}
}

const injected = batchesSlice.injectInto(rootReducer)

export const { selectBatches } = injected.selectors
