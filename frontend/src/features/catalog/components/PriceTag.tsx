import { AppChip, AppText, Stack } from '@/components/ui'
import { discountPercent, formatPrice } from '@/lib/format'

export type PriceTagProps = {
  amountPaise: number
  compareAtPaise?: number | null
  /** Prefix such as "From". */
  prefix?: string
  size?: 'small' | 'large'
}

/** Price with optional struck-through original price and "% off" chip. */
export function PriceTag({ amountPaise, compareAtPaise, prefix, size = 'small' }: PriceTagProps) {
  const off = discountPercent(amountPaise, compareAtPaise)
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
      <AppText
        variant={size === 'large' ? 'h4' : 'subtitle1'}
        component="span"
        sx={{ fontWeight: 700 }}
      >
        {prefix ? (
          <AppText component="span" variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>
            {prefix}
          </AppText>
        ) : null}
        {formatPrice(amountPaise)}
      </AppText>
      {off > 0 && compareAtPaise ? (
        <>
          <AppText
            component="span"
            variant="body2"
            color="text.secondary"
            sx={{ textDecoration: 'line-through' }}
            aria-label={`Original price ${formatPrice(compareAtPaise)}`}
          >
            {formatPrice(compareAtPaise)}
          </AppText>
          <AppChip label={`${off}% off`} size="small" color="success" sx={{ height: 22 }} />
        </>
      ) : null}
    </Stack>
  )
}
