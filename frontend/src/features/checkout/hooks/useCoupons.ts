import { useCallback, useMemo } from 'react'

import { useAuth } from '@/features/auth'
import type { PriceDetails } from '@/features/catalog'
import { useNow } from '@/hooks'
import { useAppSelector } from '@/store'

import { selectCoupons } from '../store/couponsSlice'
import type { CouponCheck } from '../types'
import { availableOffers, evaluateCoupon, findCoupon } from '../utils'

/**
 * Coupon checks for one plan at checkout. Listed offers come from `/bootstrap`; unlisted codes are checked by
 * the server (`useCouponLookup`), which also recalculates everything when paying.
 */
export function useCoupons(details: PriceDetails) {
  const { user } = useAuth()
  const coupons = useAppSelector(selectCoupons)
  const now = useNow()
  const params = useMemo(
    () => ({
      userId: user?.id ?? '',
      productId: details.product.id,
      amountPaise: details.price.amountPaise,
      now,
    }),
    [user?.id, details.product.id, details.price.amountPaise, now],
  )
  const offers = useMemo(() => availableOffers(coupons, params), [coupons, params])
  const check = useCallback(
    (code: string): CouponCheck => evaluateCoupon({ coupon: findCoupon(coupons, code), ...params }),
    [coupons, params],
  )
  return { offers, check }
}
