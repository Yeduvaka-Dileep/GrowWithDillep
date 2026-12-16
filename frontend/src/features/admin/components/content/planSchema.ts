import { z } from 'zod'

import type { Price, Product } from '@/features/catalog'
import { istEndOfDay, toIstDateInput } from '@/lib/date'

import { MAX_GRANT_DAYS } from '../../rules'
import { paiseToRupees, rupeesToPaise, RUPEES_PATTERN } from '../../utils'

/** One plan (price) of a paid course: label, amount, optional original price, access length. */
export const planSchema = z
  .object({
    priceId: z.string().nullable(),
    label: z
      .string()
      .trim()
      .min(2, 'Name the plan, e.g. “90 days”')
      .max(40, 'At most 40 characters'),
    amount: z.string().trim().regex(RUPEES_PATTERN, 'Enter an amount like 499 or 499.50'),
    compareAt: z.string().trim(),
    validityType: z.enum(['days', 'fixed']),
    days: z.string().trim(),
    endsOn: z.string(),
    isRecommended: z.boolean(),
  })
  .superRefine((p, ctx) => {
    if (p.compareAt) {
      if (!RUPEES_PATTERN.test(p.compareAt)) {
        ctx.addIssue({
          code: 'custom',
          path: ['compareAt'],
          message: 'Enter an amount or leave empty',
        })
      } else if (rupeesToPaise(p.compareAt) <= rupeesToPaise(p.amount || '0')) {
        ctx.addIssue({
          code: 'custom',
          path: ['compareAt'],
          message: 'Must be more than the price',
        })
      }
    }
    if (p.validityType === 'days') {
      const days = Number(p.days)
      if (!/^\d+$/.test(p.days) || days < 1 || days > MAX_GRANT_DAYS) {
        ctx.addIssue({ code: 'custom', path: ['days'], message: `1–${MAX_GRANT_DAYS} days` })
      }
    } else if (!p.endsOn) {
      ctx.addIssue({ code: 'custom', path: ['endsOn'], message: 'Pick the last day of access' })
    }
  })

export type PlanFormValues = z.infer<typeof planSchema>

/** A plan as the course editor sends it (`id: null` = new). */
export type PlanDraft = Omit<Price, 'id' | 'productId'> & { id: string | null }

export const newPlan = (): PlanFormValues => ({
  priceId: null,
  label: '',
  amount: '',
  compareAt: '',
  validityType: 'days',
  days: '90',
  endsOn: '',
  isRecommended: false,
})

export function toPlanForms(product: Product | null): PlanFormValues[] {
  if (!product) return [newPlan()]
  return product.prices.map((p) => ({
    priceId: p.id,
    label: p.label,
    amount: paiseToRupees(p.amountPaise),
    compareAt: p.compareAtPaise ? paiseToRupees(p.compareAtPaise) : '',
    validityType: p.fixedEndsAt ? 'fixed' : 'days',
    days: p.validityDays ? String(p.validityDays) : '',
    endsOn: p.fixedEndsAt ? toIstDateInput(p.fixedEndsAt) : '',
    isRecommended: p.isRecommended,
  }))
}

export function toPlanDrafts(plans: readonly PlanFormValues[]): PlanDraft[] {
  return plans.map((p) => ({
    id: p.priceId,
    label: p.label.trim(),
    amountPaise: rupeesToPaise(p.amount),
    compareAtPaise: p.compareAt ? rupeesToPaise(p.compareAt) : null,
    validityDays: p.validityType === 'days' ? Number(p.days) : null,
    fixedEndsAt: p.validityType === 'fixed' ? istEndOfDay(p.endsOn) : null,
    isRecommended: p.isRecommended,
  }))
}
