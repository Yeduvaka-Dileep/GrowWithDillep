import { useCallback, useMemo } from 'react'

import { useAuth } from '@/features/auth'
import { useCart, type CartItem } from '@/features/cart'
import { usePricesDetails, type PriceDetails } from '@/features/catalog'
import { useNow } from '@/hooks'
import { useAppDispatch, useAppSelector } from '@/store'

import { payForCart } from '../store/checkoutSlice'
import { selectCoupons } from '../store/couponsSlice'
import type { CartCouponCheck, PayCartInput } from '../types'
import { availableCartOffers, evaluateCartCoupon, findCoupon } from '../utils'

export type CartLine = { item: CartItem; details: PriceDetails | undefined }

export type CartTotals = {
  /** Sum of the original ("compare-at") prices, where a plan has one. */
  listPaise: number
  /** Sum of the plan prices. */
  subtotalPaise: number
  /** Coupon discount on the whole cart. */
  couponPaise: number
  totalPaise: number
}

/** Totals for a cart. Unavailable plans are left out (they cannot be paid for). */
export function cartTotals(lines: readonly CartLine[], couponPaise = 0): CartTotals {
  const priced = lines.flatMap((l) => (l.details ? [l.details.price] : []))
  const subtotalPaise = priced.reduce((sum, p) => sum + p.amountPaise, 0)
  const listPaise = priced.reduce((sum, p) => sum + (p.compareAtPaise ?? p.amountPaise), 0)
  return { listPaise, subtotalPaise, couponPaise, totalPaise: subtotalPaise - couponPaise }
}

/**
 * The cart with live prices, offers and the pay action. Prices come from the catalogue on every
 * render; the payment re-checks everything "server-side" (`payForCart`).
 */
export function useCartCheckout() {
  const cart = useCart()
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const coupons = useAppSelector(selectCoupons)
  const now = useNow()
  const details = usePricesDetails(cart.items.map((i) => i.priceId))
  const lines: CartLine[] = useMemo(
    () => cart.items.map((item, index) => ({ item, details: details[index] })),
    [cart.items, details],
  )
  const payable = useMemo(() => lines.filter((l) => l.details), [lines])
  const couponLines = useMemo(
    () =>
      payable.map((l) => ({
        productId: l.item.productId,
        amountPaise: l.details?.price.amountPaise ?? 0,
      })),
    [payable],
  )
  const userId = user?.id ?? ''
  const offers = useMemo(
    () => (userId ? availableCartOffers(coupons, { userId, lines: couponLines, now }) : []),
    [coupons, userId, couponLines, now],
  )
  const checkCoupon = useCallback(
    (code: string): CartCouponCheck =>
      evaluateCartCoupon({ coupon: findCoupon(coupons, code), userId, lines: couponLines, now }),
    [coupons, userId, couponLines, now],
  )
  const pay = useCallback(
    (input: Omit<PayCartInput, 'priceIds'>) =>
      dispatch(payForCart({ ...input, priceIds: payable.map((l) => l.item.priceId) })),
    [dispatch, payable],
  )
  return { cart, lines, payable, offers, checkCoupon, pay }
}
