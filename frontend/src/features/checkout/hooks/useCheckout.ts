import { useCallback, useMemo } from 'react'

import { useAuth } from '@/features/auth'
import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppDispatch, useAppSelector } from '@/store'

import {
  checkoutReset,
  payForPrice,
  selectCheckoutError,
  selectCheckoutStatus,
  selectOrders,
} from '../store/checkoutSlice'
import type { Order, PayInput } from '../types'
import { orderGroup } from '../utils'

export function useCheckout() {
  const dispatch = useAppDispatch()
  const status = useAppSelector(selectCheckoutStatus)
  const error = useAppSelector(selectCheckoutError)
  const pay = useCallback((input: PayInput) => dispatch(payForPrice(input)), [dispatch])
  const reset = useCallback(() => dispatch(checkoutReset()), [dispatch])
  return {
    status,
    error,
    isPaying:
      status === 'creating_order' || status === 'awaiting_payment' || status === 'verifying',
    pay,
    reset,
  }
}

/**
 * One of the signed-in user's orders, with the orders paid together with it (cart payment).
 * Loaded by `/bootstrap` (`me.orders`).
 */
export function useOrder(orderId: string | undefined): QueryResult<Order> & { group: Order[] } {
  const { user } = useAuth()
  const orders = useAppSelector(selectOrders)
  const order = orders.find((o) => o.id === orderId && o.userId === user?.id)
  const group = useMemo(() => (order ? orderGroup(orders, order) : []), [orders, order])
  return { ...useServerQuery(order), group }
}
