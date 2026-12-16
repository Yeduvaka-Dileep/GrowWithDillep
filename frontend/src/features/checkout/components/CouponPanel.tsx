import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined'
import { useState, type FormEvent } from 'react'

import { AppAlert, AppButton, AppChip, AppText, AppTextField, Stack } from '@/components/ui'
import { formatPrice } from '@/lib/format'

import type { Coupon } from '../types'
import { describeDiscount } from '../utils'

/** A coupon check for one plan or for a whole cart: both have this shape. */
type Check = { ok: true; coupon: Coupon; discountPaise: number } | { ok: false; reason: string }
type Applied = Extract<Check, { ok: true }>

export type CouponPanelProps = {
  /** Offers the admin listed for this user and plan. */
  offers: readonly Check[]
  applied: Applied | null
  /** Validates a code; returns the result so the panel can show the reason on failure. */
  onApply: (code: string) => Check | Promise<Check>
  onRemove: () => void
  disabled?: boolean
}

/** "Offers for you" plus a coupon code box. The server recalculates the discount when paying. */
export function CouponPanel({ offers, applied, onApply, onRemove, disabled }: CouponPanelProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  const apply = async (value: string) => {
    const result = await onApply(value)
    setError(result.ok ? null : result.reason)
    if (result.ok) setCode('')
  }
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (code.trim()) void apply(code)
  }

  if (applied) {
    return (
      <AppAlert
        severity="success"
        icon={<LocalOfferOutlinedIcon />}
        action={
          <AppButton color="inherit" size="small" onClick={onRemove} disabled={disabled}>
            Remove
          </AppButton>
        }
      >
        <strong>{applied.coupon.code}</strong> applied — you save{' '}
        {formatPrice(applied.discountPaise)}.
      </AppAlert>
    )
  }

  return (
    <Stack spacing={1.5}>
      {offers.length > 0 ? (
        <Stack spacing={1}>
          <AppText variant="subtitle2">Offers for you</AppText>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
            {offers.map((offer) =>
              offer.ok ? (
                <AppChip
                  key={offer.coupon.id}
                  icon={<LocalOfferOutlinedIcon />}
                  color="secondary"
                  variant="outlined"
                  label={`${offer.coupon.code} · ${describeDiscount(offer.coupon)}`}
                  onClick={disabled ? undefined : () => apply(offer.coupon.code)}
                  aria-label={`Apply offer ${offer.coupon.code}: ${offer.coupon.description}`}
                />
              ) : null,
            )}
          </Stack>
        </Stack>
      ) : null}
      <Stack
        component="form"
        noValidate
        onSubmit={handleSubmit}
        direction="row"
        spacing={1}
        sx={{ alignItems: 'flex-start' }}
      >
        <AppTextField
          size="small"
          label="Coupon code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setError(null)
          }}
          error={Boolean(error)}
          helperText={error ?? ' '}
          disabled={disabled}
          slotProps={{ htmlInput: { autoCapitalize: 'characters', spellCheck: false } }}
        />
        <AppButton type="submit" variant="outlined" disabled={disabled || !code.trim()}>
          Apply
        </AppButton>
      </Stack>
    </Stack>
  )
}
