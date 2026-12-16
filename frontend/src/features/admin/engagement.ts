import type { Account } from '@/features/auth'
import type { CartItem } from '@/features/cart'
import type { Product } from '@/features/catalog'
import type { Coupon } from '@/features/checkout'
import { isEntitlementActive, type Entitlement } from '@/features/library'
import type { Segment } from '@/features/notifications'

export type AbandonedCart = {
  userId: string
  name: string
  email: string
  phone: string | null
  lines: {
    priceId: string
    productId: string
    productName: string
    planLabel: string
    amountPaise: number
  }[]
  totalPaise: number
  oldestAddedAt: string
  /** A personal cart offer was already sent after the cart was left. */
  offerSent: boolean
}

/**
 * Signed-in learners whose cart has waited at least `minAgeHours`, most valuable first. Visitors'
 * carts live only in their browser and are not listed.
 */
export function abandonedCarts(
  carts: Readonly<Record<string, readonly CartItem[]>>,
  accounts: readonly Account[],
  products: readonly Product[],
  coupons: readonly Coupon[],
  now: number,
  minAgeHours = 24,
): AbandonedCart[] {
  return Object.entries(carts)
    .flatMap(([userId, items]): AbandonedCart[] => {
      const account = accounts.find((a) => a.id === userId)
      if (!account || account.adminRole || items.length === 0) return []
      const oldestAddedAt = items.map((i) => i.addedAt).toSorted()[0] ?? ''
      if (now - Date.parse(oldestAddedAt) < minAgeHours * 3_600_000) return []
      const lines = items.flatMap((item) => {
        const product = products.find((p) => p.id === item.productId)
        const price = product?.prices.find((p) => p.id === item.priceId)
        return product && price
          ? [
              {
                priceId: price.id,
                productId: product.id,
                productName: product.name,
                planLabel: price.label,
                amountPaise: price.amountPaise,
              },
            ]
          : []
      })
      if (lines.length === 0) return []
      return [
        {
          userId,
          name: account.name,
          email: account.email,
          phone: account.phone,
          lines,
          totalPaise: lines.reduce((sum, l) => sum + l.amountPaise, 0),
          oldestAddedAt,
          offerSent: coupons.some(
            (c) =>
              c.id.startsWith('cpn_cart_') &&
              c.userIds.includes(userId) &&
              c.createdAt >= oldestAddedAt,
          ),
        },
      ]
    })
    .toSorted((a, b) => b.totalPaise - a.totalPaise)
}

/** How many learners a message would reach (active, non-staff accounts). */
export function segmentReach(
  segment: Segment,
  accounts: readonly Account[],
  entitlements: readonly Entitlement[],
  now: number,
): number {
  const learners = accounts.filter((a) => !a.adminRole && a.status === 'active')
  if (segment.userIds.length > 0)
    return learners.filter((a) => segment.userIds.includes(a.id)).length
  const customers = new Set(
    entitlements.filter((e) => isEntitlementActive(e, now)).map((e) => e.userId),
  )
  return learners.filter((a) => {
    if (segment.who === 'customers' && !customers.has(a.id)) return false
    if (segment.who === 'non_customers' && customers.has(a.id)) return false
    return (
      segment.interests.length === 0 ||
      segment.interests.some((i) => a.profile.interests.includes(i))
    )
  }).length
}
