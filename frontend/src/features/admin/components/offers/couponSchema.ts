import { z } from 'zod'

import type { Coupon } from '@/features/checkout'
import { istEndOfDay, istStartOfDay, toIstDateInput } from '@/lib/date'

import type { CouponDraft } from '../../store/commands/offerCommands'
import { paiseToRupees, rupeesToPaise, RUPEES_PATTERN } from '../../utils'

export const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9]{3,20}$/, '3–20 letters or digits, no spaces'),
    description: z.string().trim().min(3, 'Describe the offer').max(120, 'At most 120 characters'),
    discountType: z.enum(['percent', 'flat']),
    value: z.string().trim(),
    productIds: z.array(z.string()),
    userIds: z.array(z.string()),
    startsOn: z.string(),
    endsOn: z.string(),
    maxRedemptions: z
      .string()
      .trim()
      .regex(/^\d{0,6}$/, 'Whole number, or leave empty'),
    showAtCheckout: z.boolean(),
    isActive: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.discountType === 'percent') {
      const n = Number(v.value)
      if (!/^\d{1,3}$/.test(v.value) || n < 1 || n > 100) {
        ctx.addIssue({ code: 'custom', path: ['value'], message: 'A whole percent from 1 to 100' })
      }
    } else if (!RUPEES_PATTERN.test(v.value) || rupeesToPaise(v.value) < 100) {
      ctx.addIssue({ code: 'custom', path: ['value'], message: 'An amount of at least ₹1' })
    }
    if (v.startsOn && v.endsOn && v.endsOn < v.startsOn) {
      ctx.addIssue({
        code: 'custom',
        path: ['endsOn'],
        message: 'Must be on or after the start date',
      })
    }
  })

export type CouponFormValues = z.infer<typeof couponSchema>

export function toCouponForm(
  coupon: Coupon | null,
  preset?: Partial<CouponFormValues>,
): CouponFormValues {
  if (!coupon) {
    return {
      code: '',
      description: '',
      discountType: 'percent',
      value: '10',
      productIds: [],
      userIds: [],
      startsOn: '',
      endsOn: '',
      maxRedemptions: '',
      showAtCheckout: true,
      isActive: true,
      ...preset,
    }
  }
  return {
    code: coupon.code,
    description: coupon.description,
    discountType: coupon.discountType,
    value: coupon.discountType === 'percent' ? String(coupon.value) : paiseToRupees(coupon.value),
    productIds: coupon.productIds,
    userIds: coupon.userIds,
    startsOn: coupon.startsAt ? toIstDateInput(coupon.startsAt) : '',
    endsOn: coupon.endsAt ? toIstDateInput(coupon.endsAt) : '',
    maxRedemptions: coupon.maxRedemptions === null ? '' : String(coupon.maxRedemptions),
    showAtCheckout: coupon.showAtCheckout,
    isActive: coupon.isActive,
  }
}

export function toCouponDraft(id: string | null, v: CouponFormValues): CouponDraft {
  return {
    id,
    code: v.code,
    description: v.description.trim(),
    discountType: v.discountType,
    value: v.discountType === 'percent' ? Number(v.value) : rupeesToPaise(v.value),
    productIds: v.productIds,
    userIds: v.userIds,
    startsAt: v.startsOn ? istStartOfDay(v.startsOn) : null,
    // The offer ends after the last day (exclusive end).
    endsAt: v.endsOn ? istEndOfDay(v.endsOn) : null,
    maxRedemptions: v.maxRedemptions ? Number(v.maxRedemptions) : null,
    showAtCheckout: v.showAtCheckout,
    isActive: v.isActive,
  }
}
