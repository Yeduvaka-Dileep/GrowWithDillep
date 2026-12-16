import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import { useParams } from 'react-router'

import { NotFoundView, QueryView } from '@/components/feedback'
import {
  AppAlert,
  AppButton,
  AppCard,
  AppHeading,
  AppText,
  CardContent,
  Divider,
  Stack,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import type { Order } from '@/features/checkout'
import { useDocumentTitle } from '@/hooks'
import { formatDate, formatPrice } from '@/lib/format'

import { OrderStatusChip } from '../components/OrderStatusChip'
import { useMyOrder } from '../hooks/useMyOrders'

/** `/account/orders/:orderId`: a printable receipt (save as PDF from the print dialog). */
export function OrderReceiptPage() {
  useDocumentTitle('Receipt')
  const { orderId } = useParams()
  const query = useMyOrder(orderId)
  return (
    <QueryView
      query={query}
      notFound={
        <NotFoundView title="Order not found" backTo="/account/orders" backLabel="All orders" />
      }
    >
      {(order) => <Receipt order={order} />}
    </QueryView>
  )
}

function Receipt({ order }: { order: Order }) {
  const { user } = useAuth()
  const listPrice = order.amountPaise + order.discountPaise
  const rows: [string, string][] = [
    ['Order', order.id],
    ['Date', formatDate(order.createdAt)],
    ['Billed to', user ? `${user.name} · ${user.email}` : '—'],
    ['Course / plan', `${order.productName} — ${order.planLabel}`],
    ['Payment reference', order.paymentRef ?? '—'],
    ...(order.groupId
      ? ([['Paid together', 'With other courses in one cart payment (same reference)']] as [
          string,
          string,
        ][])
      : []),
    ...(order.accessUntil && order.status === 'paid'
      ? ([['Access until', formatDate(order.accessUntil)]] as [string, string][])
      : []),
  ]
  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', displayPrint: 'none' }}>
        <AppButton startIcon={<ArrowBackIcon />} to="/account/orders">
          All orders
        </AppButton>
        {order.status !== 'failed' ? (
          <AppButton
            variant="outlined"
            startIcon={<PrintOutlinedIcon />}
            onClick={() => window.print()}
          >
            Print / save PDF
          </AppButton>
        ) : null}
      </Stack>
      <AppCard>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}
          >
            <AppHeading level={1} look="h4">
              {order.status === 'failed' ? 'Payment attempt' : 'Receipt'}
            </AppHeading>
            <OrderStatusChip status={order.status} />
          </Stack>
          {order.status === 'failed' ? (
            <AppAlert severity="error" sx={{ mt: 2 }}>
              This payment did not go through and no money was taken.
            </AppAlert>
          ) : null}
          {order.refund ? (
            <AppAlert severity="info" sx={{ mt: 2 }} title="Refunded">
              {formatPrice(order.refund.amountPaise)} was refunded on {formatDate(order.refund.at)}.
              Reason: {order.refund.reason}. Access from this order has ended.
            </AppAlert>
          ) : null}
          <Divider sx={{ my: 3 }} />
          <Stack component="dl" spacing={1.25} sx={{ m: 0 }}>
            {rows.map(([label, value]) => (
              <Row key={label} label={label} value={value} />
            ))}
          </Stack>
          <Divider sx={{ my: 3 }} />
          <Stack component="dl" spacing={1.25} sx={{ m: 0 }}>
            <Row label="Price" value={formatPrice(listPrice)} />
            {order.couponCode ? (
              <Row
                label={`Offer ${order.couponCode}`}
                value={`− ${formatPrice(order.discountPaise)}`}
              />
            ) : null}
            <Row
              label={order.status === 'paid' ? 'Paid (incl. GST)' : 'Amount'}
              value={formatPrice(order.amountPaise)}
              strong
            />
          </Stack>
          {order.status === 'failed' ? (
            <AppButton
              variant="contained"
              to={`/checkout/${order.priceId}`}
              sx={{ mt: 3, displayPrint: 'none' }}
            >
              Try the payment again
            </AppButton>
          ) : null}
        </CardContent>
      </AppCard>
    </Stack>
  )
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
      <AppText component="dt" variant={strong ? 'subtitle1' : 'body2'} color="text.secondary">
        {label}
      </AppText>
      <AppText
        component="dd"
        variant={strong ? 'subtitle1' : 'body2'}
        sx={{ m: 0, fontWeight: strong ? 800 : 600, textAlign: 'right', wordBreak: 'break-word' }}
      >
        {value}
      </AppText>
    </Stack>
  )
}
