import type { LearnerProfile, LearnerType, Qualification } from '@/features/auth'
import type { Order } from '@/features/checkout'

import type { GoalsFormValues } from './schemas'

/** Form values ← stored profile (empty strings for "not answered"). */
export function goalsFromProfile(profile: LearnerProfile, fallbackInterests: string[] = []) {
  return {
    interests: profile.interests.length > 0 ? profile.interests : fallbackInterests,
    learnerType: profile.learnerType ?? '',
    qualification: profile.qualification ?? '',
    state: profile.state ?? '',
    city: profile.city ?? '',
    targetExam: profile.targetExam ?? '',
  } satisfies GoalsFormValues
}

/** Stored profile patch ← form values ("" becomes null). */
export function profileFromGoals(values: GoalsFormValues): Partial<LearnerProfile> {
  const orNull = (value: string) => value.trim() || null
  return {
    interests: values.interests,
    learnerType: (orNull(values.learnerType) as LearnerType | null) ?? null,
    qualification: (orNull(values.qualification) as Qualification | null) ?? null,
    state: orNull(values.state),
    city: orNull(values.city),
    targetExam: orNull(values.targetExam),
  }
}

export type OrderTotals = {
  /** Money actually paid and not refunded. */
  savedPaise: number
  paid: number
  refunded: number
  failed: number
}

/** Totals for the "Orders & payments" page. */
export function orderTotals(orders: readonly Order[]): OrderTotals {
  return orders.reduce<OrderTotals>(
    (totals, order) => {
      if (order.status === 'paid') {
        totals.savedPaise += order.discountPaise
        totals.paid += 1
      } else if (order.status === 'refunded') totals.refunded += 1
      else totals.failed += 1
      return totals
    },
    { savedPaise: 0, paid: 0, refunded: 0, failed: 0 },
  )
}

/** How complete a learner's profile is (0–100), to nudge them to finish it. */
export function profileCompleteness(user: {
  phone: string | null
  profile: LearnerProfile
}): number {
  const { profile } = user
  const checks = [
    Boolean(user.phone),
    profile.interests.length > 0,
    Boolean(profile.learnerType),
    Boolean(profile.qualification),
    Boolean(profile.state),
    Boolean(profile.targetExam),
    Boolean(profile.avatarUrl),
  ]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}

export const AVATAR_MAX_MB = 2
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** Check a chosen photo: JPG, PNG or WebP up to 2 MB (SVG is refused: it can carry scripts). */
export function checkAvatarFile(file: { type: string; size: number }): string | null {
  if (!AVATAR_TYPES.includes(file.type)) return 'Choose a JPG, PNG or WebP photo.'
  if (file.size > AVATAR_MAX_MB * 1024 * 1024)
    return `The photo must be ${AVATAR_MAX_MB} MB or smaller.`
  return null
}
