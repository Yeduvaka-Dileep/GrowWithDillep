import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { Account } from '../types'

/**
 * Every user account, as `/bootstrap` gives it to staff who may see users (`admin.accounts`).
 * Learners get an empty list. Changes go through the admin API, then the data is reloaded.
 */
export type AccountsState = { items: Account[] }

const fromServer = (data: ServerData | null): Account[] =>
  (data?.admin?.accounts as Account[] | undefined) ?? []

export const accountsSlice = createSlice({
  name: 'accounts',
  initialState: (): AccountsState => ({ items: fromServer(latestServerData()) }),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (state, action) => {
      state.items = fromServer(action.payload)
    })
  },
  selectors: {
    selectAccounts: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof accountsSlice> {}
}

const injected = accountsSlice.injectInto(rootReducer)

export const { selectAccounts } = injected.selectors
