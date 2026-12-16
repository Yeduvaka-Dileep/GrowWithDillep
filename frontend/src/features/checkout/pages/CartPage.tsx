import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'

import { EmptyState } from '@/components/feedback'
import { PageContainer, PageHeader } from '@/components/layout'
import {
  AppAlert,
  AppButton,
  AppCard,
  AppHeading,
  AppSwitch,
  AppText,
  CardContent,
  Divider,
  Grid,
  Stack,
  notify,
} from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useWishlist } from '@/features/cart'
import { useDocumentTitle } from '@/hooks'
import { formatPrice, pluralize } from '@/lib/format'
import { useAppSelector } from '@/store'

import { CartLineCard } from '../components/CartLineCard'
import { CouponPanel } from '../components/CouponPanel'
import { useCartCheckout, cartTotals } from '../hooks/useCartCheckout'
import { useCheckout } from '../hooks/useCheckout'
import { useCouponLookup } from '../hooks/useCouponLookup'
import { selectIsTestPayment } from '../store/checkoutSlice'

/**
 * `/cart`: every plan the learner added, paid together in one payment (or one at a time by
 * keeping just one plan). Visitors can fill the cart; paying asks them to log in first.
 */
export function CartPage() {
  useDocumentTitle('Cart')
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const wishlist = useWishlist()
  const { cart, lines, payable, offers, checkCoupon, pay } = useCartCheckout()
  const { status, error, isPaying, reset } = useCheckout()
  const [simulateFailure, setSimulateFailure] = useState(false)
  const testMode = useAppSelector(selectIsTestPayment)
  const priceIds = useMemo(() => payable.map((l) => l.item.priceId), [payable])
  const lookup = useCouponLookup(priceIds)
  const [appliedCode, setAppliedCode] = useState<string | null>(null)
  const appliedCheck = appliedCode ? checkCoupon(appliedCode) : null
  const applied = appliedCheck?.ok ? appliedCheck : null
  const totals = cartTotals(lines, applied?.discountPaise ?? 0)

  useEffect(() => {
    reset()
  }, [reset])

  if (lines.length === 0) {
    return (
      <PageContainer>
        <PageHeader title="Your cart" />
        <EmptyState
          icon={<ShoppingCartOutlinedIcon fontSize="inherit" />}
          title="Your cart is empty"
          description="Add one or more course plans and pay for them together."
          action={
            <AppButton variant="contained" to="/courses">
              Browse courses
            </AppButton>
          }
        />
      </PageContainer>
    )
  }

  const handlePay = async () => {
    const result = await pay({ couponCode: applied?.coupon.code ?? null, simulateFailure })
    if (result.meta.requestStatus === 'fulfilled' && Array.isArray(result.payload)) {
      const orders = result.payload
      cart.purchased(orders.map((o) => o.priceId))
      notify.success(`Payment successful — ${pluralize(orders.length, 'course')} unlocked.`)
      if (orders[0]) navigate(`/checkout/success/${orders[0].id}`, { replace: true })
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Your cart"
        subtitle={`${pluralize(lines.length, 'plan')} · pay for everything in one payment.`}
        actions={
          <AppButton variant="outlined" to="/courses">
            Add more courses
          </AppButton>
        }
      />
      <Grid container spacing={{ xs: 3, md: 4 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack
            component="ul"
            spacing={2}
            aria-label="Plans in your cart"
            sx={{ listStyle: 'none', p: 0, m: 0 }}
          >
            {lines.map((line) => {
              const courseId =
                line.details?.product.kind === 'course'
                  ? line.details.product.resourceIds[0]
                  : undefined
              return (
                <li key={line.item.priceId}>
                  <CartLineCard
                    line={line}
                    onRemove={() => cart.remove(line.item.priceId)}
                    onSaveForLater={
                      courseId
                        ? () => {
                            if (!wishlist.has(courseId)) wishlist.toggle(courseId)
                            cart.remove(line.item.priceId)
                            notify.info('Moved to your wishlist.')
                          }
                        : undefined
                    }
                  />
                </li>
              )
            })}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <AppCard sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
              <Stack spacing={2}>
                <AppHeading level={2} look="h6">
                  Summary
                </AppHeading>
                <Stack component="dl" spacing={1} sx={{ m: 0 }}>
                  {totals.listPaise > totals.subtotalPaise ? (
                    <>
                      <Row label="Price" value={formatPrice(totals.listPaise)} />
                      <Row
                        label="Discount"
                        value={`− ${formatPrice(totals.listPaise - totals.subtotalPaise)}`}
                      />
                    </>
                  ) : null}
                  {applied ? (
                    <Row
                      label={`Coupon ${applied.coupon.code}`}
                      value={`− ${formatPrice(applied.discountPaise)}`}
                    />
                  ) : null}
                  <Divider />
                  <Row label="Total (incl. GST)" value={formatPrice(totals.totalPaise)} strong />
                </Stack>
                {isAuthenticated ? (
                  <>
                    <CouponPanel
                      offers={offers}
                      applied={applied}
                      onApply={async (code) => {
                        const local = checkCoupon(code)
                        const result = local.ok ? local : await lookup(code)
                        if (result.ok) setAppliedCode(result.coupon.code)
                        return result
                      }}
                      onRemove={() => setAppliedCode(null)}
                      disabled={isPaying}
                    />
                    {testMode ? (
                      <AppSwitch
                        label="Simulate a declined payment (test mode)"
                        checked={simulateFailure}
                        onChange={(event) => setSimulateFailure(event.target.checked)}
                        disabled={isPaying}
                      />
                    ) : null}
                    {status === 'failed' && error ? (
                      <AppAlert severity="error" role="alert" title="Payment failed">
                        {error}
                      </AppAlert>
                    ) : null}
                    <AppButton
                      variant="contained"
                      size="large"
                      startIcon={<LockOutlinedIcon />}
                      loading={isPaying}
                      disabled={payable.length === 0}
                      onClick={handlePay}
                    >
                      {status === 'failed' ? 'Try again' : `Pay ${formatPrice(totals.totalPaise)}`}
                    </AppButton>
                  </>
                ) : (
                  <AppButton variant="contained" size="large" to="/login?next=/cart">
                    Log in to pay
                  </AppButton>
                )}
                <AppText variant="caption" color="text.secondary">
                  Each course gets its own access period and receipt. Content is for online viewing
                  on this site only and cannot be downloaded.
                </AppText>
              </Stack>
            </CardContent>
          </AppCard>
        </Grid>
      </Grid>
    </PageContainer>
  )
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
      <AppText
        component="dt"
        variant={strong ? 'subtitle1' : 'body2'}
        color={strong ? 'text.primary' : 'text.secondary'}
      >
        {label}
      </AppText>
      <AppText
        component="dd"
        variant={strong ? 'subtitle1' : 'body2'}
        sx={{ m: 0, fontWeight: strong ? 800 : 500 }}
      >
        {value}
      </AppText>
    </Stack>
  )
}
