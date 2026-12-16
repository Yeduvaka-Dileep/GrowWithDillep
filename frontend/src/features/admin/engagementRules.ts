/**
 * Checks for the engagement screens (exams, messages, cart offers). Each returns the first
 * problem as a sentence, or `null`. Tested in `engagementRules.test.ts`.
 */
import type { Exam } from '@/features/careers'
import type { Segment } from '@/features/notifications'

import { isLinkTarget } from './siteRules'

const https = (url: string) => /^https:\/\/\S+$/.test(url)
const valid = (iso: string | null) => iso !== null && !Number.isNaN(Date.parse(iso))
const first = (...problems: (string | null)[]) => problems.find((p) => p !== null) ?? null

export function examProblem(exam: Exam): string | null {
  return first(
    exam.name.trim().length >= 3 ? null : 'Write the exam name.',
    exam.conductingBody.trim() ? null : 'Write who conducts the exam.',
    valid(exam.applyStartsAt) && valid(exam.applyEndsAt) ? null : 'Enter the application dates.',
    Date.parse(exam.applyEndsAt) > Date.parse(exam.applyStartsAt)
      ? null
      : 'Applications must close after they open.',
    exam.examDate === null ||
      (valid(exam.examDate) && Date.parse(exam.examDate) >= Date.parse(exam.applyEndsAt))
      ? null
      : 'The exam date must be after applications close (or leave it empty for “to be announced”).',
    https(exam.officialUrl) ? null : 'Link the official site with a full https:// address.',
  )
}

export type BroadcastDraft = { title: string; body: string; link: string | null; segment: Segment }

export function broadcastProblem(draft: BroadcastDraft): string | null {
  return first(
    draft.title.trim().length >= 5 && draft.title.length <= 80
      ? null
      : 'The title should be 5 to 80 characters.',
    draft.body.length <= 300 ? null : 'Keep the message under 300 characters.',
    draft.link === null || isLinkTarget(draft.link.trim())
      ? null
      : 'Use a site path like /courses or a full https:// address.',
  )
}

export const CART_OFFER_MAX_PERCENT = 30
export const CART_OFFER_MAX_DAYS = 14

export function cartOfferProblem(offer: {
  percent: number
  days: number
  productIds: string[]
}): string | null {
  return first(
    Number.isInteger(offer.percent) && offer.percent >= 5 && offer.percent <= CART_OFFER_MAX_PERCENT
      ? null
      : `Offer 5% to ${CART_OFFER_MAX_PERCENT}% off.`,
    Number.isInteger(offer.days) && offer.days >= 1 && offer.days <= CART_OFFER_MAX_DAYS
      ? null
      : `Keep the offer valid for 1 to ${CART_OFFER_MAX_DAYS} days.`,
    offer.productIds.length > 0 ? null : 'This cart is empty.',
  )
}
