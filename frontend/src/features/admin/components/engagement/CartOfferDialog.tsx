import { useState } from 'react'

import { AppButton, AppDialog, AppSelect, AppText, Stack } from '@/components/ui'
import { formatPrice } from '@/lib/format'

import type { AbandonedCart } from '../../engagement'
import { useAdminCommand } from '../../hooks/useAdminCommand'
import { sendCartOffer } from '../../store/commands/engagementCommands'

const PERCENTS = [5, 10, 15, 20, 25, 30]
const DAYS = [1, 2, 3, 5, 7, 14]

/** A personal discount for one learner's cart, delivered to their notification bell. */
export function CartOfferDialog({ cart, onClose }: { cart: AbandonedCart; onClose: () => void }) {
  const [percent, setPercent] = useState(10)
  const [days, setDays] = useState(3)
  const send = useAdminCommand(
    sendCartOffer,
    (coupon) => `Offer ${coupon.code} sent to ${cart.name}.`,
  )
  const after = Math.round(cart.totalPaise * (1 - percent / 100))

  return (
    <AppDialog
      open
      onClose={onClose}
      title={`Send ${cart.name} an offer`}
      actions={
        <>
          <AppButton onClick={onClose}>Cancel</AppButton>
          <AppButton
            variant="contained"
            loading={send.isPending}
            onClick={async () => {
              const outcome = await send.mutateAsync({
                userId: cart.userId,
                userName: cart.name,
                percent,
                days,
                productIds: [...new Set(cart.lines.map((l) => l.productId))],
              })
              if (outcome.ok) onClose()
            }}
          >
            Send offer
          </AppButton>
        </>
      }
    >
      <Stack spacing={2}>
        <AppText variant="body2" color="text.secondary">
          They get a one-time code for the {cart.lines.length === 1 ? 'plan' : 'plans'} in their
          cart, shown in their notifications and at checkout.
        </AppText>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <AppSelect
            fullWidth
            size="small"
            label="Discount"
            value={String(percent)}
            options={PERCENTS.map((p) => ({ value: String(p), label: `${p}% off` }))}
            onChange={(v) => setPercent(Number(v))}
          />
          <AppSelect
            fullWidth
            size="small"
            label="Valid for"
            value={String(days)}
            options={DAYS.map((d) => ({
              value: String(d),
              label: `${d} ${d === 1 ? 'day' : 'days'}`,
            }))}
            onChange={(v) => setDays(Number(v))}
          />
        </Stack>
        <AppText>
          Cart {formatPrice(cart.totalPaise)} → about <strong>{formatPrice(after)}</strong> with the
          offer.
        </AppText>
      </Stack>
    </AppDialog>
  )
}
