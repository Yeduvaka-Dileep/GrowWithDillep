import { useCallback } from 'react'

import { api } from '@/api/http'
import { toErrorMessage } from '@/lib/errors'
import { useAppDispatch } from '@/store'

import { couponFound } from '../store/couponsSlice'
import type { CartCouponCheck, Coupon } from '../types'

type Validation = {
  ok: true
  coupon: Coupon
  discountPaise: number
  perLine: number[]
  totalPaise: number
}

/**
 * Checks a typed code with the server (`POST /checkout/coupons/validate`). Listed offers are
 * checked in the browser; a code that is not listed (shared by the team, not shown at checkout)
 * is only known to the server. A valid one is kept so the totals can show its discount.
 */
export function useCouponLookup(priceIds: readonly string[]) {
  const dispatch = useAppDispatch()
  return useCallback(
    async (code: string): Promise<CartCouponCheck & { totalPaise?: number }> => {
      try {
        const answer = await api.post<Validation>('/checkout/coupons/validate', {
          code,
          priceIds,
        })
        dispatch(couponFound(answer.coupon))
        return answer
      } catch (error) {
        return { ok: false, reason: toErrorMessage(error) }
      }
    },
    [dispatch, priceIds],
  )
}
