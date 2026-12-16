import { createSelector, createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer, type RootState } from '@/store'

import type { Entitlement } from '../types'

/**
 * Access records from `/bootstrap`: the learner's own (`me.entitlements`), or everyone's for staff
 * who may see users (`admin.entitlements`). Granting, extending and revoking happen on the server
 * (payment, admin API); the data is then reloaded.
 */
export type EntitlementsState = { items: Entitlement[] }

const fromServer = (data: ServerData | null): EntitlementsState => ({
  items: ((data?.admin?.entitlements ?? data?.me?.entitlements) as Entitlement[] | undefined) ?? [],
})

export const entitlementsSlice = createSlice({
  name: 'entitlements',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectAllEntitlements: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof entitlementsSlice> {}
}

const injected = entitlementsSlice.injectInto(rootReducer)

export const { selectAllEntitlements } = injected.selectors

export const selectEntitlementsForUser = createSelector(
  [selectAllEntitlements, (_: RootState, userId: string | undefined) => userId],
  (items, userId) => (userId ? items.filter((e) => e.userId === userId) : []),
)

/** The user's non-revoked entitlement on exactly this resource (the one a renewal extends). */
export const selectRenewableEntitlement = createSelector(
  [
    selectAllEntitlements,
    (_: RootState, userId: string | undefined, resourceId: string) => ({ userId, resourceId }),
  ],
  (items, { userId, resourceId }) =>
    items.find((e) => e.userId === userId && e.resource.id === resourceId && e.status === 'active'),
)
