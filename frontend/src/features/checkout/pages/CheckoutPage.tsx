import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import { NotFoundView, PageSkeleton, QueryView } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import {
  AppAlert,
  AppButton,
  AppCard,
  AppHeading,
  AppSwitch,
  AppText,
  CardContent,
  Grid,
  Stack,
  notify,
} from '@/components/ui'
import { usePriceDetails, type PriceDetails } from '@/features/catalog'
import { calculateNewExpiry, useRenewableEntitlement } from '@/features/library'
import { useDocumentTitle, useNow } from '@/hooks'
import { formatDate, formatPrice } from '@/lib/format'
import { useAppSelector } from '@/store'

import { CouponPanel } from '../components/CouponPanel'
import { OrderSummary } from '../components/OrderSummary'
import { useCheckout } from '../hooks/useCheckout'
import { useCouponLookup } from '../hooks/useCouponLookup'
import { useCoupons } from '../hooks/useCoupons'
import { selectIsTestPayment } from '../store/checkoutSlice'
import type { CheckoutStatus } from '../types'

const STEP_TEXT: Partial<Record<CheckoutStatus, string>> = {
  creating_order: 'Creating your order…',
  awaiting_payment: 'Waiting for payment confirmation…',
  verifying: 'Verifying payment and unlocking your access…',
}

export function CheckoutPage() {
  useDocumentTitle('Checkout')
  const { priceId } = useParams()
  const query = usePriceDetails(priceId)
  return (
    <PageContainer>
      <QueryView
        query={query}
        loading={<PageSkeleton variant="detail" />}
        notFound={
          <NotFoundView
            title="Plan not available"
            description="This plan does not exist or is no longer on sale."
            backTo="/courses"
            backLabel="Browse courses"
          />
        }
      >
        {(details) => <Checkout details={details} />}
      </QueryView>
    </PageContainer>
  )
}

function Checkout({ details }: { details: PriceDetails }) {
  const navigate = useNavigate()
  const { status, error, isPaying, pay, reset } = useCheckout()
  const [simulateFailure, setSimulateFailure] = useState(false)
  const { price, resources } = details
  const { offers, check } = useCoupons(details)
  const lookup = useCouponLookup(useMemo(() => [price.id], [price.id]))
  const testMode = useAppSelector(selectIsTestPayment)
  const [appliedCode, setAppliedCode] = useState<string | null>(null)
  // Re-checked on every render, so an offer that ends while the page is open drops off.
  const appliedCheck = appliedCode ? check(appliedCode) : null
  const applied = appliedCheck?.ok ? appliedCheck : null
  const totalPaise = price.amountPaise - (applied?.discountPaise ?? 0)

  // Renewal preview: the same rule the server applies (max(now, current expiry) + validity).
  const existing = useRenewableEntitlement(resources[0]?.id)
  const now = useNow()
  const currentExpiry =
    existing && Date.parse(existing.expiresAt) > now ? existing.expiresAt : undefined
  const accessUntil = calculateNewExpiry({
    currentExpiresAt: existing?.expiresAt,
    validityDays: price.validityDays,
    fixedEndsAt: price.fixedEndsAt,
    now,
  })
  const addsNothing = Boolean(currentExpiry && accessUntil === currentExpiry)

  useEffect(() => {
    reset()
  }, [reset])

  const handlePay = async () => {
    const result = await pay({
      priceId: price.id,
      couponCode: applied?.coupon.code ?? null,
      simulateFailure,
    })
    if (
      result.meta.requestStatus === 'fulfilled' &&
      result.payload &&
      typeof result.payload === 'object'
    ) {
      notify.success('Payment successful — your access is ready.')
      navigate(`/checkout/success/${result.payload.id}`, { replace: true })
    }
  }

  return (
    <>
      <PageHeader title="Checkout" subtitle="Review your plan and complete the payment." />
      <Grid container spacing={{ xs: 3, md: 4 }}>
        <Grid size={{ xs: 12, md: 5 }} sx={{ order: { md: 1 } }}>
          <OrderSummary
            details={details}
            accessUntil={accessUntil}
            currentExpiry={currentExpiry}
            coupon={
              applied ? { code: applied.coupon.code, discountPaise: applied.discountPaise } : null
            }
          />
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <AppCard>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Stack spacing={2.5}>
                <AppHeading level={2} look="h6">
                  Payment
                </AppHeading>
                {currentExpiry ? (
                  <AppAlert severity="info">
                    You already have access until {formatDate(currentExpiry)}.{' '}
                    {addsNothing
                      ? 'This plan would not extend it.'
                      : `This purchase extends it to ${formatDate(accessUntil)} — no days are lost.`}
                  </AppAlert>
                ) : null}
                <CouponPanel
                  offers={offers}
                  applied={applied}
                  onApply={async (code) => {
                    const local = check(code)
                    const result = local.ok ? local : await lookup(code)
                    if (result.ok) setAppliedCode(result.coupon.code)
                    return result
                  }}
                  onRemove={() => setAppliedCode(null)}
                  disabled={isPaying}
                />
                {testMode ? (
                  <>
                    <AppAlert severity="warning" title="Test mode">
                      Payments are simulated: no money moves. The server still checks the price and
                      the offer, and unlocks access only after the payment is verified.
                    </AppAlert>
                    <AppSwitch
                      label="Simulate a declined payment"
                      checked={simulateFailure}
                      onChange={(event) => setSimulateFailure(event.target.checked)}
                      disabled={isPaying}
                    />
                  </>
                ) : null}
                {status === 'failed' && error ? (
                  <AppAlert severity="error" role="alert" title="Payment failed">
                    {error}
                  </AppAlert>
                ) : null}
                <AppText
                  role="status"
                  variant="body2"
                  color="text.secondary"
                  sx={{ minHeight: 20 }}
                >
                  {STEP_TEXT[status] ?? ''}
                </AppText>
                <AppButton
                  variant="contained"
                  size="large"
                  startIcon={<LockOutlinedIcon />}
                  loading={isPaying}
                  disabled={addsNothing}
                  onClick={handlePay}
                >
                  {status === 'failed' ? 'Try again' : `Pay ${formatPrice(totalPaise)}`}
                </AppButton>
                <AppText variant="caption" color="text.secondary">
                  By paying you agree to the Terms of use and Refund policy. Access is for online
                  viewing on this site only; content cannot be downloaded.
                </AppText>
              </Stack>
            </CardContent>
          </AppCard>
        </Grid>
      </Grid>
    </>
  )
}
