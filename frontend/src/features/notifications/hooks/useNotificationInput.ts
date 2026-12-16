import { useMemo } from 'react'

import { useAuth, useInterests } from '@/features/auth'
import { useExamReminders, useExams } from '@/features/careers'
import { useCart, useWishlist } from '@/features/cart'
import { useCoursesByIds, useFromPrices } from '@/features/catalog'
import { couponState, describeDiscount, selectCoupons } from '@/features/checkout'
import { isEntitlementActive, useMyEntitlements } from '@/features/library'
import { discountPercent } from '@/lib/format'
import { useAppSelector } from '@/store'

import { selectBroadcasts } from '../store/notificationsSlice'
import type { NotificationInput } from '../types'

/**
 * Collects what the bell needs from the other features (all from `/bootstrap`): access ending,
 * reminded exams, wishlist and personal offers, the cart, and the admin's messages.
 */
export function useNotificationInput(now: number): NotificationInput | null {
  const { user } = useAuth()
  const { interests } = useInterests()
  const entitlements = useMyEntitlements().data
  const exams = useExams().data
  const reminders = useExamReminders().ids
  const wishlist = useWishlist().ids
  const wishCourses = useCoursesByIds(wishlist).data
  const fromPrice = useFromPrices()
  const coupons = useAppSelector(selectCoupons)
  const cart = useCart().items
  const broadcasts = useAppSelector(selectBroadcasts)

  return useMemo(() => {
    if (!user) return null
    const active = (entitlements ?? []).filter(
      (e) => isEntitlementActive(e, now) || (e.status === 'active' && Date.parse(e.startsAt) > now),
    )
    // A renewal adds a later entitlement for the same course: only the last end date counts.
    const lastEnd = new Map<string, (typeof active)[number]>()
    for (const e of active) {
      const previous = lastEnd.get(e.resource.id)
      if (!previous || e.expiresAt > previous.expiresAt) lastEnd.set(e.resource.id, e)
    }
    const oldest = cart.map((i) => i.addedAt).toSorted()[0] ?? null
    return {
      userId: user.id,
      isCustomer: active.some((e) => isEntitlementActive(e, now)),
      interests,
      expiring: [...lastEnd.values()].map((e) => ({
        id: e.id,
        title: e.resource.title,
        href: e.resource.type === 'course' ? `/courses/${e.resource.slug}` : '/library',
        expiresAt: e.expiresAt,
      })),
      exams: (exams ?? []).filter((e) => reminders.includes(e.id)),
      wishlistOffers: (wishCourses ?? []).flatMap((course) => {
        const price = fromPrice(course)
        const percentOff = price ? discountPercent(price.amountPaise, price.compareAtPaise) : 0
        return price && percentOff > 0
          ? [
              {
                courseId: course.id,
                title: course.title,
                href: `/courses/${course.slug}`,
                priceId: price.id,
                percentOff,
              },
            ]
          : []
      }),
      personalOffers: coupons
        .filter(
          (c) =>
            c.userIds.includes(user.id) &&
            !c.redeemedBy.includes(user.id) &&
            couponState(c, now) === 'active',
        )
        .map((c) => ({
          id: c.id,
          code: c.code,
          description: c.description || describeDiscount(c),
          endsAt: c.endsAt,
        })),
      cart: { count: cart.length, oldestAddedAt: oldest },
      broadcasts,
    }
  }, [
    user,
    interests,
    entitlements,
    exams,
    reminders,
    wishCourses,
    fromPrice,
    coupons,
    cart,
    broadcasts,
    now,
  ])
}
