import { useMemo } from 'react'

import { useAuth } from '@/features/auth'
import { selectOrders, type Order } from '@/features/checkout'
import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppSelector } from '@/store'

/**
 * The signed-in user's orders, newest first. Loaded by `/bootstrap` (`me.orders`);
 * `GET /me/orders` gives the same list.
 */
export function useMyOrders(): QueryResult<Order[]> {
  const { user, status } = useAuth()
  const orders = useAppSelector(selectOrders)
  const mine = useMemo(
    () =>
      orders
        .filter((o) => o.userId === user?.id)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [orders, user?.id],
  )
  const result = useServerQuery(mine)
  return status === 'unknown' ? { ...result, data: undefined, isPending: true } : result
}

/** One of the user's own orders (another user's id is "not found"). */
export function useMyOrder(orderId: string | undefined): QueryResult<Order> {
  const query = useMyOrders()
  return { ...query, data: query.data?.find((o) => o.id === orderId) }
}
