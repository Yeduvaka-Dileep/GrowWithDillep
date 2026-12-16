import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { Coupon } from '../types'

/**
 * Offers from `/bootstrap`: the ones the learner may use (`me.coupons`), or every offer for staff
 * (`admin.coupons`). Offers are saved through `/admin/offers`; codes are checked by the server at checkout.
 */
export type CouponsState = { items: Coupon[] }

const fromServer = (data: ServerData | null): CouponsState => ({
  items: ((data?.admin?.coupons ?? data?.me?.coupons) as Coupon[] | undefined) ?? [],
})

export const couponsSlice = createSlice({
  name: 'coupons',
  initialState: () => fromServer(latestServerData()),
  reducers: {
    /** A code the learner typed that is not listed (the server confirmed it applies). */
    couponFound: (state, action: PayloadAction<Coupon>) => {
      if (!state.items.some((c) => c.id === action.payload.id)) state.items.push(action.payload)
    },
  },
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectCoupons: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof couponsSlice> {}
}

const injected = couponsSlice.injectInto(rootReducer)

export const { selectCoupons } = injected.selectors
export const { couponFound } = couponsSlice.actions
