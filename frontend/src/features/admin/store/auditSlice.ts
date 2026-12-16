import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { AuditEntry } from '../types'

/** The activity log from `/bootstrap` (`admin.audit`, newest first). The server writes it on every admin change;
 * owners see everything, other staff only renewal reminders. */
export type AuditState = { items: AuditEntry[] }

const fromServer = (data: ServerData | null): AuditState => ({
  items: (data?.admin?.audit as AuditEntry[] | undefined) ?? [],
})

export const auditSlice = createSlice({
  name: 'audit',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectAuditEntries: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof auditSlice> {}
}

const injected = auditSlice.injectInto(rootReducer)

export const { selectAuditEntries } = injected.selectors
