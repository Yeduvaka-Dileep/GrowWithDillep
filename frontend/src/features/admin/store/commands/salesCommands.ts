import type { Order } from '@/features/checkout'

import { adminCommand } from './adminCommand'

export type RefundInput = {
  orderId: string
  reason: string
  /** Refund the money but let the user keep the access (a goodwill refund). */
  keepAccess?: boolean
}

/**
 * Full refund of a paid order (`POST /admin/orders/:id/refund`, permission `orders.refund`).
 * Unless `keepAccess`, the access the order gave ends at once. Returns how many access records
 * the server removed.
 */
export const refundOrder = adminCommand(
  'refundOrder',
  'orders.refund',
  ({ orderId, reason, keepAccess = false }: RefundInput, { api }) =>
    api.post<{ order: Order; removedAccess: number }>(
      `/admin/orders/${encodeURIComponent(orderId)}/refund`,
      { reason: reason.trim(), keepAccess },
    ),
)
