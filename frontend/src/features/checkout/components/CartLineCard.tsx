import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'

import { AppAlert, AppButton, AppCard, AppText, CardContent, Stack } from '@/components/ui'
import { PriceTag, validityLabel } from '@/features/catalog'
import { calculateNewExpiry, useRenewableEntitlement } from '@/features/library'
import { useNow } from '@/hooks'
import { formatDate } from '@/lib/format'

import type { CartLine } from '../hooks/useCartCheckout'

export type CartLineCardProps = {
  line: CartLine
  onRemove: () => void
  /** Move a course plan to the wishlist (only for single-course products). */
  onSaveForLater?: () => void
}

/** One plan in the cart: what it unlocks, how long, the price, and renewal information. */
export function CartLineCard({ line, onRemove, onSaveForLater }: CartLineCardProps) {
  const { details } = line
  const existing = useRenewableEntitlement(details?.resources[0]?.id)
  const now = useNow()

  if (!details) {
    return (
      <AppAlert
        severity="warning"
        action={
          <AppButton color="inherit" size="small" onClick={onRemove}>
            Remove
          </AppButton>
        }
      >
        A plan in your cart is no longer on sale.
      </AppAlert>
    )
  }

  const { product, price } = details
  const current = existing && Date.parse(existing.expiresAt) > now ? existing.expiresAt : undefined
  const newEnd = calculateNewExpiry({
    currentExpiresAt: existing?.expiresAt,
    validityDays: price.validityDays,
    fixedEndsAt: price.fixedEndsAt,
    now,
  })
  const addsNothing = Boolean(current && newEnd === current)

  return (
    <AppCard component="article" aria-label={product.name}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between' }}
        >
          <Stack spacing={0.5} sx={{ minWidth: 0 }}>
            <AppText variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>
              {product.name}
            </AppText>
            <AppText variant="body2" color="text.secondary">
              {price.label}
              {price.fixedEndsAt
                ? ` · until ${formatDate(price.fixedEndsAt)}`
                : ` · ${validityLabel(price)}`}
            </AppText>
            {current && !addsNothing ? (
              <AppText variant="body2" color="success.main">
                Renewal: your access moves from {formatDate(current)} to {formatDate(newEnd)}.
              </AppText>
            ) : null}
          </Stack>
          <PriceTag amountPaise={price.amountPaise} compareAtPaise={price.compareAtPaise} />
        </Stack>
        {addsNothing ? (
          <AppAlert severity="warning" sx={{ mt: 1.5 }}>
            You already have access until {formatDate(current ?? newEnd)}; this plan would not
            extend it.
          </AppAlert>
        ) : null}
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap' }}>
          <AppButton
            size="small"
            color="error"
            startIcon={<DeleteOutlinedIcon />}
            onClick={onRemove}
          >
            Remove
          </AppButton>
          {onSaveForLater ? (
            <AppButton size="small" startIcon={<FavoriteBorderIcon />} onClick={onSaveForLater}>
              Save for later
            </AppButton>
          ) : null}
        </Stack>
      </CardContent>
    </AppCard>
  )
}
