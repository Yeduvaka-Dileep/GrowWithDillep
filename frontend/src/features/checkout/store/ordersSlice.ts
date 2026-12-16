import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { Order } from '../types'

/**
 * Orders from `/bootstrap`: the learner's own (`me.orders`), or all of them for staff with
 * `orders.view` (`admin.orders`). Checkout and refunds happen on the server; the data is then reloaded.
 */
export type OrdersState = { items: Order[] }

const fromServer = (data: ServerData | null): OrdersState => ({
  items: ((data?.admin?.orders ?? data?.me?.orders) as Order[] | undefined) ?? [],
})

export const ordersSlice = createSlice({
  name: 'orders',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: {
    selectOrders: (state) => state.items,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof ordersSlice> {}
}

const injected = ordersSlice.injectInto(rootReducer)

export const { selectOrders } = injected.selectors
