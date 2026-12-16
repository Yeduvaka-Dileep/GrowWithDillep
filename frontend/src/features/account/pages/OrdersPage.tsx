import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { PageHeader } from '@/components/layout'
import { AppButton, AppPaper, AppTabs, AppText, Box, Grid, Stack } from '@/components/ui'
import type { OrderStatus } from '@/features/checkout'
import { useDocumentTitle } from '@/hooks'
import { formatPrice, pluralize } from '@/lib/format'

import { OrderCard } from '../components/OrderCard'
import { useMyOrders } from '../hooks/useMyOrders'
import { orderTotals } from '../utils'

type Filter = 'all' | OrderStatus

const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'failed', label: 'Failed' },
]

/** `/account/orders?status=`: payment history and purchases, with receipts. */
export function OrdersPage() {
  useDocumentTitle('Orders & payments')
  const query = useMyOrders()
  const [params, setParams] = useSearchParams()
  const filter = FILTERS.find((f) => f.value === params.get('status'))?.value ?? 'all'
  const orders = useMemo(
    () => (query.data ?? []).filter((o) => filter === 'all' || o.status === filter),
    [query.data, filter],
  )
  const totals = orderTotals(query.data ?? [])

  return (
    <>
      <PageHeader title="Orders & payments" subtitle="Everything you have bought, with receipts." />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="list" />}
        isEmpty={(data) => data.length === 0}
        empty={
          <EmptyState
            icon={<ReceiptLongOutlinedIcon fontSize="inherit" />}
            title="No orders yet"
            description="When you buy a course, the payment and receipt appear here."
            action={
              <AppButton variant="contained" to="/courses">
                Browse courses
              </AppButton>
            }
          />
        }
      >
        {() => (
          <Stack spacing={3}>
            <Grid container spacing={2}>
              {[
                { label: 'Saved with offers', value: formatPrice(totals.savedPaise) },
                { label: 'Purchases', value: String(totals.paid) },
              ].map((tile) => (
                <Grid key={tile.label} size={{ xs: 12, sm: 6 }}>
                  <AppPaper variant="outlined" sx={{ p: 2 }}>
                    <AppText variant="body2" color="text.secondary">
                      {tile.label}
                    </AppText>
                    <AppText variant="h5" component="p" sx={{ fontWeight: 800 }}>
                      {tile.value}
                    </AppText>
                  </AppPaper>
                </Grid>
              ))}
            </Grid>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <AppTabs<Filter>
                aria-label="Order status"
                value={filter}
                onChange={(value) =>
                  setParams(value === 'all' ? {} : { status: value }, { replace: true })
                }
                tabs={FILTERS}
              />
            </Box>
            <AppText variant="body2" color="text.secondary" role="status">
              {pluralize(orders.length, 'order')}
            </AppText>
            <Stack
              component="ul"
              spacing={2}
              aria-label="Orders"
              sx={{ listStyle: 'none', p: 0, m: 0 }}
            >
              {orders.map((order) => (
                <li key={order.id}>
                  <OrderCard order={order} />
                </li>
              ))}
            </Stack>
          </Stack>
        )}
      </QueryView>
    </>
  )
}
