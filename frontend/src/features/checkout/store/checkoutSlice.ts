import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded } from '@/api/serverData'
import { rootReducer } from '@/store'

import type { CheckoutStatus } from '../types'
import { payForCart, payForPrice, stepChanged } from './payment'

export { selectOrders } from './ordersSlice'
export { payForCart, payForPrice } from './payment'

/**
 * `status`/`error` are the checkout flow (client state). `provider` comes from `/bootstrap`:
 * `mock` is test mode (no money moves, a declined payment can be simulated). Orders live in
 * `ordersSlice`; the payment thunks in `payment.ts`.
 */
export type CheckoutState = {
  status: CheckoutStatus
  error: string | null
  provider: string
}

const initialState = (): CheckoutState => ({
  status: 'idle',
  error: null,
  provider: latestServerData()?.payments.provider ?? 'mock',
})

export const checkoutSlice = createSlice({
  name: 'checkout',
  initialState,
  reducers: {
    /** Called when the checkout page opens, so a previous attempt's state does not leak in. */
    checkoutReset: (state) => {
      state.status = 'idle'
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(serverDataLoaded, (state, action) => {
        state.provider = action.payload.payments.provider
      })
      .addCase(stepChanged, (state, action) => {
        state.status = action.payload
      })
      .addMatcher(
        (action) => payForPrice.pending.match(action) || payForCart.pending.match(action),
        (state) => {
          state.status = 'creating_order'
          state.error = null
        },
      )
      .addMatcher(
        (action) => payForPrice.fulfilled.match(action) || payForCart.fulfilled.match(action),
        (state) => {
          state.status = 'succeeded'
        },
      )
      .addMatcher(
        (action) => payForPrice.rejected.match(action) || payForCart.rejected.match(action),
        (state, action: { payload?: string }) => {
          state.status = 'failed'
          state.error = action.payload ?? 'Something went wrong. Please try again.'
        },
      )
  },
  selectors: {
    selectCheckoutStatus: (state) => state.status,
    selectCheckoutError: (state) => state.error,
    selectIsTestPayment: (state) => state.provider !== 'razorpay',
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof checkoutSlice> {}
}

const injected = checkoutSlice.injectInto(rootReducer)

export const { selectCheckoutStatus, selectCheckoutError, selectIsTestPayment } = injected.selectors
export const { checkoutReset } = checkoutSlice.actions
