import { AppButton, AppCard, AppText, CardContent, Stack } from '@/components/ui'
import type { Order } from '@/features/checkout'
import { formatDate, formatPrice } from '@/lib/format'

import { OrderStatusChip } from './OrderStatusChip'

/** One order in the history: what, when, how much, status and the next action. */
export function OrderCard({ order }: { order: Order }) {
  return (
    <AppCard
      component="article"
      aria-label={`${order.productName}, ${formatDate(order.createdAt)}`}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Stack spacing={0.5} sx={{ minWidth: 0 }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}
            >
              <AppText variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
                {order.productName}
              </AppText>
              <OrderStatusChip status={order.status} />
            </Stack>
            <AppText variant="body2" color="text.secondary">
              {order.planLabel} · {formatDate(order.createdAt)} · Order {order.id}
            </AppText>
            {order.couponCode ? (
              <AppText variant="body2" color="success.main">
                Offer {order.couponCode}: you saved {formatPrice(order.discountPaise)}
              </AppText>
            ) : null}
            {order.status === 'paid' && order.accessUntil ? (
              <AppText variant="body2" color="text.secondary">
                Access until {formatDate(order.accessUntil)}
              </AppText>
            ) : null}
          </Stack>
          <Stack spacing={1} sx={{ alignItems: { sm: 'flex-end' }, flexShrink: 0 }}>
            <AppText variant="h6" component="p">
              {formatPrice(order.amountPaise)}
            </AppText>
            <Stack direction="row" spacing={1}>
              {order.status === 'failed' ? (
                <AppButton size="small" variant="contained" to={`/checkout/${order.priceId}`}>
                  Try again
                </AppButton>
              ) : null}
              <AppButton size="small" variant="outlined" to={`/account/orders/${order.id}`}>
                {order.status === 'failed' ? 'Details' : 'Receipt'}
              </AppButton>
            </Stack>
          </Stack>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
