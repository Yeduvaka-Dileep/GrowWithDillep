import { z } from 'zod'

import { istEndOfDay } from '@/lib/date'

import { MAX_GRANT_DAYS } from '../../rules'
import type { GrantAccessInput } from '../../store/commands/userCommands'

export const grantSchema = z
  .object({
    resourceId: z.string().min(1, 'Choose a course or section'),
    durationType: z.enum(['days', 'fixed']),
    days: z.string().trim(),
    endsOn: z.string(),
    label: z.string().trim().max(80, 'At most 80 characters'),
  })
  .superRefine((v, ctx) => {
    if (v.durationType === 'days') {
      const days = Number(v.days)
      if (!/^\d+$/.test(v.days) || days < 1 || days > MAX_GRANT_DAYS) {
        ctx.addIssue({ code: 'custom', path: ['days'], message: `1–${MAX_GRANT_DAYS} days` })
      }
    } else if (!v.endsOn) {
      ctx.addIssue({ code: 'custom', path: ['endsOn'], message: 'Pick the last day of access' })
    }
  })

export type GrantFormValues = z.infer<typeof grantSchema>

export const GRANT_DEFAULTS: GrantFormValues = {
  resourceId: '',
  durationType: 'days',
  days: '30',
  endsOn: '',
  label: '',
}

export function toGrantInput(userId: string, v: GrantFormValues): GrantAccessInput {
  return {
    userId,
    resourceId: v.resourceId,
    validityDays: v.durationType === 'days' ? Number(v.days) : null,
    fixedEndsAt: v.durationType === 'fixed' ? istEndOfDay(v.endsOn) : null,
    label: v.label,
  }
}
