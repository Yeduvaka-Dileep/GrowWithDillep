import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import { useParams } from 'react-router'

import { NotFoundView, QueryView } from '@/components/feedback'
import { PageContainer } from '@/components/layout'
import {
  AppButton,
  AppCard,
  AppHeading,
  AppText,
  CardContent,
  Divider,
  Stack,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { formatDate, formatPrice } from '@/lib/format'

import { useOrder } from '../hooks/useCheckout'

export function OrderSuccessPage() {
  useDocumentTitle('Payment successful')
  const { orderId } = useParams()
  const query = useOrder(orderId)

  return (
    <PageContainer maxWidth="sm">
      <QueryView
        query={query}
        notFound={
          <NotFoundView title="Order not found" backTo="/library" backLabel="Go to My Library" />
        }
      >
        {(order) => (
          <AppCard>
            <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
              <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
                <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 64 }} aria-hidden />
                <AppHeading level={1} look="h4">
                  Payment successful
                </AppHeading>
                {query.group.length > 1 ? (
                  <AppText color="text.secondary">
                    {query.group.length} courses are unlocked with one payment.
                  </AppText>
                ) : (
                  <AppText color="text.secondary">
                    {order.accessUntil
                      ? `You can now watch ${order.productName} until ${formatDate(order.accessUntil)}.`
                      : `Your purchase of ${order.productName} is complete.`}
                  </AppText>
                )}
              </Stack>
              {query.group.length > 1 ? (
                <Stack
                  component="ul"
                  aria-label="Courses unlocked"
                  spacing={1}
                  sx={{ listStyle: 'none', p: 0, mt: 3, mb: 0 }}
                >
                  {query.group.map((o) => (
                    <Stack
                      key={o.id}
                      component="li"
                      direction="row"
                      sx={{ justifyContent: 'space-between', gap: 2 }}
                    >
                      <AppText variant="body2">
                        <strong>{o.productName}</strong> — {o.planLabel}
                        {o.accessUntil ? `, until ${formatDate(o.accessUntil)}` : ''}
                      </AppText>
                      <AppText variant="body2" sx={{ fontWeight: 600 }}>
                        {formatPrice(o.amountPaise)}
                      </AppText>
                    </Stack>
                  ))}
                </Stack>
              ) : null}
              <Divider sx={{ my: 3 }} />
              <Stack component="dl" spacing={1} sx={{ m: 0 }}>
                {[
                  ...(query.group.length > 1
                    ? [
                        ['Orders', query.group.map((o) => o.id).join(', ')],
                        [
                          'Amount paid',
                          formatPrice(query.group.reduce((sum, o) => sum + o.amountPaise, 0)),
                        ],
                      ]
                    : [
                        ['Order', order.id],
                        ['Plan', order.planLabel],
                        ['Amount paid', formatPrice(order.amountPaise)],
                      ]),
                  ['Date', formatDate(order.createdAt)],
                  ['Payment reference', order.paymentRef ?? '—'],
                ].map(([label, value]) => (
                  <Stack
                    key={label}
                    direction="row"
                    sx={{ justifyContent: 'space-between', gap: 2 }}
                  >
                    <AppText component="dt" variant="body2" color="text.secondary">
                      {label}
                    </AppText>
                    <AppText
                      component="dd"
                      variant="body2"
                      sx={{ m: 0, fontWeight: 600, wordBreak: 'break-all' }}
                    >
                      {value}
                    </AppText>
                  </Stack>
                ))}
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 4 }}>
                <AppButton variant="contained" to="/library" fullWidth>
                  Go to My Library
                </AppButton>
                <AppButton variant="outlined" to="/account/orders" fullWidth>
                  View receipts
                </AppButton>
                <AppButton variant="outlined" to="/courses" fullWidth>
                  Browse more courses
                </AppButton>
              </Stack>
            </CardContent>
          </AppCard>
        )}
      </QueryView>
    </PageContainer>
  )
}
