import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined'
import { useState } from 'react'
import { useNavigate } from 'react-router'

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
import { useRequireLogin } from '@/features/auth'
import { AddToCartButton } from '@/features/cart'
import type { AccessInfo } from '@/features/library'
import { formatDate } from '@/lib/format'

import type { Course, Product } from '../types'
import { courseLessons } from '../utils'
import { PlanSelector } from './PlanSelector'

export type PurchasePanelProps = {
  course: Course
  access: AccessInfo | undefined
  products: readonly Product[]
}

const defaultPriceId = (products: readonly Product[]) => {
  const prices = products.flatMap((p) => p.prices)
  return (prices.find((p) => p.isRecommended) ?? prices[0])?.id
}

/**
 * The paid course page's call to action, driven by the access decision:
 * open in the player (owned / admin) · buy (locked) · renew (expiring / expired).
 * Visitors see the plans; buying or adding to the cart asks them to log in first.
 */
export function PurchasePanel({ course, access, products }: PurchasePanelProps) {
  const [selectedPriceId, setSelectedPriceId] = useState(() => defaultPriceId(products))
  const navigate = useNavigate()
  const { guard } = useRequireLogin()

  if (!access) return null
  const selectedProductId = products.find((p) =>
    p.prices.some((price) => price.id === selectedPriceId),
  )?.id

  const startLearning = guard(() => void navigate(`/learn/${course.slug}`))

  const canBuy =
    ['locked', 'expired', 'expiring', 'login_required'].includes(access.state) &&
    course.visibility === 'paid'
  const preview = access.canView ? undefined : courseLessons(course).find((l) => l.isPreview)
  const isRenewal = access.state === 'expired' || access.state === 'expiring'

  return (
    <AppCard id="plans" sx={{ position: { md: 'sticky' }, top: { md: 88 }, scrollMarginTop: 88 }}>
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack spacing={2}>
          {access.canView ? (
            <>
              <AccessSummary access={access} />
              <AppButton
                variant="contained"
                size="large"
                startIcon={<PlayArrowIcon />}
                onClick={startLearning}
              >
                {access.state === 'owned' || access.state === 'expiring'
                  ? 'Continue learning'
                  : 'Start learning'}
              </AppButton>
            </>
          ) : null}

          {preview ? (
            <AppButton
              variant="outlined"
              size="large"
              startIcon={<PlayArrowIcon />}
              to={`/learn/${course.slug}?lesson=${encodeURIComponent(preview.id)}`}
            >
              Open free preview
            </AppButton>
          ) : null}

          {access.state === 'expired' && access.expiresAt ? (
            <AppAlert severity="error" title="Your access has ended">
              It ended on {formatDate(access.expiresAt)}. Renew to continue where you left off.
            </AppAlert>
          ) : null}

          {canBuy && products.length > 0 ? (
            <>
              {access.canView ? <Divider /> : null}
              <AppHeading level={2} look="h6">
                {isRenewal ? 'Renew your access' : 'Choose your plan'}
              </AppHeading>
              {isRenewal ? (
                <AppText variant="body2" color="text.secondary">
                  The new period starts when your current access ends, so renewing early never loses
                  days.
                </AppText>
              ) : null}
              <PlanSelector
                products={products}
                selectedPriceId={selectedPriceId}
                onSelect={setSelectedPriceId}
              />
              <AppButton
                variant={access.canView ? 'outlined' : 'contained'}
                size="large"
                startIcon={<ShoppingCartOutlinedIcon />}
                disabled={!selectedPriceId}
                to={selectedPriceId ? `/checkout/${selectedPriceId}` : undefined}
              >
                {isRenewal ? 'Renew now' : 'Buy now'}
              </AppButton>
              {selectedProductId && selectedPriceId ? (
                <AddToCartButton
                  size="large"
                  priceId={selectedPriceId}
                  productId={selectedProductId}
                />
              ) : null}
              <AppText variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                Prices include GST. Paid content opens only in your account — it cannot be
                downloaded to your device or printed.
              </AppText>
            </>
          ) : null}

          {canBuy && products.length === 0 ? (
            <AppAlert severity="info">This course is not on sale right now.</AppAlert>
          ) : null}
        </Stack>
      </CardContent>
    </AppCard>
  )
}

function AccessSummary({ access }: { access: AccessInfo }) {
  switch (access.state) {
    case 'owned':
    case 'expiring':
      return (
        <AppAlert
          severity={access.state === 'expiring' ? 'warning' : 'success'}
          title="You have access"
        >
          {access.expiresAt ? `Until ${formatDate(access.expiresAt)}.` : null}
        </AppAlert>
      )
    case 'admin':
      return <AppAlert severity="info">You can view this course as an admin.</AppAlert>
    default:
      return <AppAlert severity="success">This course is free for everyone.</AppAlert>
  }
}
