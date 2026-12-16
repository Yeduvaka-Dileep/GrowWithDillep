import type { Exam } from '@/features/careers'
import type { Coupon } from '@/features/checkout'
import type { Broadcast } from '@/features/notifications'
import type { ReviewStatus } from '@/features/reviews'

import {
  broadcastProblem,
  cartOfferProblem,
  examProblem,
  type BroadcastDraft,
} from '../../engagementRules'
import { adminCommand, CommandError } from './adminCommand'

/** The same checks as the server, for an instant message before the request. */
const check = (problem: string | null) => {
  if (problem) throw new CommandError(problem)
}

const reviewPath = (id: string) => `/admin/reviews/${encodeURIComponent(id)}`
const examPath = (id: string) => `/admin/careers/exams/${encodeURIComponent(id)}`

/** Create or update an exam in the calendar (`PUT /admin/careers/exams/:id`). */
export const saveExam = adminCommand(
  'saveExam',
  'site.write',
  ({ exam }: { exam: Exam }, { api }) => {
    check(examProblem(exam))
    return api.put<Exam>(examPath(exam.id), { ...exam, name: exam.name.trim() })
  },
)

/** Deletes the exam and everyone's reminders for it. */
export const deleteExam = adminCommand(
  'deleteExam',
  'site.write',
  async ({ exam }: { exam: Exam }, { api }) => {
    await api.delete(examPath(exam.id))
  },
)

/** Approve or reject a learner's review (approved ones appear on the course page). */
export const moderateReview = adminCommand(
  'moderateReview',
  'content.write',
  async ({ id, status }: { id: string; status: Exclude<ReviewStatus, 'pending'> }, { api }) => {
    await api.post(`${reviewPath(id)}/moderate`, { status })
  },
)

/** Reply under a review (empty removes the reply). */
export const replyToReview = adminCommand(
  'replyToReview',
  'content.write',
  async ({ id, reply }: { id: string; reply: string }, { api }) => {
    if (reply.trim().length > 500) throw new CommandError('Keep the reply under 500 characters.')
    await api.post(`${reviewPath(id)}/reply`, { reply: reply.trim() })
  },
)

export const deleteReview = adminCommand(
  'deleteReview',
  'content.write',
  async ({ id }: { id: string }, { api }) => {
    await api.delete(reviewPath(id))
  },
)

/**
 * Copies an approved review to the homepage testimonials (the first testimonials block; the
 * server adds one at the end of the homepage if there is none).
 */
export const promoteReview = adminCommand(
  'promoteReview',
  'site.write',
  async ({ id }: { id: string }, { api }) => {
    await api.post(`${reviewPath(id)}/promote`)
  },
)

/** A message to learners' notification bells: everyone, customers, goals, or named people. */
export const sendBroadcast = adminCommand(
  'sendBroadcast',
  'site.write',
  (draft: BroadcastDraft, { api }) => {
    check(broadcastProblem(draft))
    return api.post<Broadcast>('/admin/broadcasts', {
      title: draft.title.trim(),
      body: draft.body.trim(),
      link: draft.link?.trim() || null,
      segment: draft.segment,
    })
  },
)

/** Deletes a sent message: it disappears from bells. */
export const deleteBroadcast = adminCommand(
  'deleteBroadcast',
  'site.write',
  async ({ id }: { id: string }, { api }) => {
    await api.delete(`/admin/broadcasts/${encodeURIComponent(id)}`)
  },
)

/**
 * Win back an abandoned cart (`POST /admin/carts/offer`): the server makes a personal one-use code
 * for the plans in it (5–30%, 1–14 days) and sends a message to the learner's bell.
 */
export const sendCartOffer = adminCommand(
  'sendCartOffer',
  'access.grant',
  (
    offer: {
      userId: string
      userName: string
      percent: number
      days: number
      productIds: string[]
    },
    { api },
  ) => {
    check(cartOfferProblem(offer))
    const { userName: _name, ...body } = offer
    return api.post<Coupon>('/admin/carts/offer', body)
  },
)
