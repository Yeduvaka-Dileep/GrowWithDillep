import { useState } from 'react'

import { AppCard, AppText, CardActionArea, CardContent, Stack } from '@/components/ui'
import type { Account } from '@/features/auth'
import type { Order } from '@/features/checkout'
import { formatDate, formatPrice } from '@/lib/format'

import { OrderDialog } from '../sales/OrderDialog'
import { OrderStatusChip } from '../sales/OrderStatusChip'

export type UserOrdersProps = { account: Account; orders: readonly Order[] }

/** A user's orders (newest first); one opens the order with its refund option. */
export function UserOrders({ account, orders }: UserOrdersProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = orders.find((o) => o.id === openId)
  const paid = orders.filter((o) => o.status === 'paid').reduce((t, o) => t + o.amountPaise, 0)
  return (
    <AppCard>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 1 } }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, mb: 1 }}>
          <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
            Orders
          </AppText>
          <AppText variant="body2" color="text.secondary">
            {formatPrice(paid)} paid in all
          </AppText>
        </Stack>
        {orders.length === 0 ? (
          <AppText variant="body2" color="text.secondary" sx={{ pb: 1 }}>
            No orders yet.
          </AppText>
        ) : (
          <Stack component="ul" aria-label="Orders" sx={{ p: 0, m: 0, listStyle: 'none', mx: -2 }}>
            {orders.map((o) => (
              <li key={o.id}>
                <CardActionArea onClick={() => setOpenId(o.id)} sx={{ px: 2, py: 1 }}>
                  <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                    <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
                      <AppText variant="body2" noWrap sx={{ fontWeight: 600 }}>
                        {o.productName}
                      </AppText>
                      <AppText variant="caption" color="text.secondary">
                        {o.planLabel} · {formatDate(o.createdAt)}
                      </AppText>
                    </Stack>
                    <AppText variant="body2">{formatPrice(o.amountPaise)}</AppText>
                    <OrderStatusChip status={o.status} />
                  </Stack>
                </CardActionArea>
              </li>
            ))}
          </Stack>
        )}
      </CardContent>
      {open ? <OrderDialog order={open} account={account} onClose={() => setOpenId(null)} /> : null}
    </AppCard>
  )
}
