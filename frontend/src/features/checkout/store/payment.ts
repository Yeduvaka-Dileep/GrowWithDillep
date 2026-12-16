import { createAction } from '@reduxjs/toolkit'

import { api, ApiError } from '@/api/http'
import { refreshServerData } from '@/api/serverData'
import { selectCurrentUser } from '@/features/auth'
import { selectSiteConfig } from '@/features/cms'
import { toErrorMessage } from '@/lib/errors'
import { createAppAsyncThunk, type AppDispatch, type RootState } from '@/store'

import type { CheckoutStatus, Order, PayCartInput, PayInput } from '../types'
import { openRazorpay, type GatewayOrder } from './razorpay'

/** Progress of the payment flow (handled by the checkout slice). */
export const stepChanged = createAction<CheckoutStatus>('checkout/stepChanged')

const IN_PROGRESS: CheckoutStatus[] = ['creating_order', 'awaiting_payment', 'verifying']

/** Double-click / double-submit protection: one payment at a time. */
const notPaying = (_input: unknown, { getState }: { getState: () => RootState }) =>
  !IN_PROGRESS.includes(getState().checkout?.status ?? 'idle')

/** What `POST /checkout/orders` answers: the amount is fixed by the server. */
/** `free`: nothing to pay (a 100 % offer), so no payment window opens. */
type CreatedPayment = GatewayOrder & { paymentId: string; provider: 'mock' | 'razorpay' | 'free' }

const DECLINED = 'The payment was declined. No money was taken — please try again.'

type Thunk = { getState: () => RootState; dispatch: AppDispatch }

/**
 * One payment for one or more plans (backend docs/api/checkout.md):
 * `POST /checkout/orders` → Razorpay Checkout (skipped by the local `mock` provider) →
 * `POST /checkout/verify`. Access is granted only by the server after verification; the page never
 * sends an amount. Resolves with the paid orders (one per plan, sharing `groupId`).
 */
async function pay(
  priceIds: string[],
  couponCode: string | null,
  simulateFailure: boolean,
  { getState, dispatch }: Thunk,
): Promise<Order[]> {
  const user = selectCurrentUser(getState())
  if (!user) throw new Error('Please log in to continue.')
  dispatch(stepChanged('creating_order'))
  const payment = await api.post<CreatedPayment>('/checkout/orders', { priceIds, couponCode })

  dispatch(stepChanged('awaiting_payment'))
  let proof: { gatewayPaymentId?: string; signature?: string; failed?: boolean } = {}
  if (payment.provider === 'razorpay') {
    const site = selectSiteConfig(getState())
    const result = await openRazorpay(payment, user, {
      siteName: site.brand.name,
      description: priceIds.length > 1 ? `${priceIds.length} courses` : 'Course access',
    })
    proof = result ?? { failed: true }
  }

  dispatch(stepChanged('verifying'))
  try {
    const { orders } = await api.post<{ orders: Order[] }>('/checkout/verify', {
      paymentId: payment.paymentId,
      ...proof,
      simulateFailure,
    })
    return orders
  } finally {
    // Paid (access, cart, coupon use) or failed (the failed order shows in My orders).
    await dispatch(refreshServerData())
  }
}

const reason = (error: unknown) =>
  error instanceof ApiError && error.status === 402 ? DECLINED : toErrorMessage(error)

/** Buys one plan (the checkout page). */
export const payForPrice = createAppAsyncThunk(
  'checkout/payForPrice',
  async (
    { priceId, couponCode = null, simulateFailure = false }: PayInput,
    { getState, dispatch, rejectWithValue },
  ) => {
    try {
      const [order] = await pay([priceId], couponCode, simulateFailure, { getState, dispatch })
      if (!order) return rejectWithValue(DECLINED)
      return order
    } catch (error) {
      return rejectWithValue(reason(error))
    }
  },
  { condition: notPaying },
)

/** Pays for the whole cart in one payment: one order per plan, each with its own access. */
export const payForCart = createAppAsyncThunk(
  'checkout/payForCart',
  async (
    { priceIds, couponCode = null, simulateFailure = false }: PayCartInput,
    { getState, dispatch, rejectWithValue },
  ) => {
    if (priceIds.length === 0) return rejectWithValue('Your cart is empty.')
    try {
      return await pay(priceIds, couponCode, simulateFailure, { getState, dispatch })
    } catch (error) {
      return rejectWithValue(reason(error))
    }
  },
  { condition: notPaying },
)
