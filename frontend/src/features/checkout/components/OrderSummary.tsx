import CheckIcon from '@mui/icons-material/Check'

import { AppCard, AppHeading, AppText, CardContent, Divider, Stack } from '@/components/ui'
import { validityLabel, type PriceDetails } from '@/features/catalog'
import { formatDate, formatPrice } from '@/lib/format'

export type OrderSummaryProps = {
  details: PriceDetails
  /** When the user's access will end after this purchase (includes renewal). */
  accessUntil: string
  /** The current end date when this purchase extends existing access. */
  currentExpiry?: string
  /** Applied coupon (code and discount in paise). */
  coupon?: { code: string; discountPaise: number } | null
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
      <AppText
        variant={strong ? 'subtitle1' : 'body2'}
        color={strong ? 'text.primary' : 'text.secondary'}
      >
        {label}
      </AppText>
      <AppText variant={strong ? 'subtitle1' : 'body2'} sx={{ fontWeight: strong ? 700 : 500 }}>
        {value}
      </AppText>
    </Stack>
  )
}

/** What the user is buying, until when, and the total. */
export function OrderSummary({
  details,
  accessUntil,
  currentExpiry,
  coupon = null,
}: OrderSummaryProps) {
  const { product, price, resources } = details
  const discount = price.compareAtPaise ? price.compareAtPaise - price.amountPaise : 0
  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack spacing={2}>
          <AppHeading level={2} look="h6">
            Order summary
          </AppHeading>
          <div>
            <AppText variant="subtitle1">{product.name}</AppText>
            <AppText variant="body2" color="text.secondary">
              {price.label}
              {price.fixedEndsAt ? '' : ` · ${validityLabel(price)}`}
            </AppText>
          </div>
          <Stack component="ul" spacing={0.75} sx={{ listStyle: 'none', p: 0, m: 0 }}>
            {resources.map((resource) => (
              <Stack key={resource.id} component="li" direction="row" spacing={1}>
                <CheckIcon fontSize="small" color="success" aria-hidden />
                <AppText variant="body2">
                  {resource.type === 'section'
                    ? `Everything in “${resource.title}”`
                    : resource.title}
                </AppText>
              </Stack>
            ))}
          </Stack>
          <Divider />
          <Stack spacing={1}>
            {currentExpiry ? (
              <Row label="Current access ends" value={formatDate(currentExpiry)} />
            ) : null}
            <Row
              label={currentExpiry ? 'New end date' : 'Access until'}
              value={formatDate(accessUntil)}
            />
          </Stack>
          <Divider />
          <Stack spacing={1}>
            {discount > 0 && price.compareAtPaise ? (
              <>
                <Row label="Price" value={formatPrice(price.compareAtPaise)} />
                <Row label="Discount" value={`− ${formatPrice(discount)}`} />
              </>
            ) : null}
            {coupon ? (
              <Row
                label={`Coupon ${coupon.code}`}
                value={`− ${formatPrice(coupon.discountPaise)}`}
              />
            ) : null}
            <Row
              label="Total (incl. GST)"
              value={formatPrice(price.amountPaise - (coupon?.discountPaise ?? 0))}
              strong
            />
          </Stack>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
