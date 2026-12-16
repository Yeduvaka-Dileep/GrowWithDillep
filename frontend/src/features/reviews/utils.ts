import type { Review, ReviewInput, ReviewSummary } from './types'

/** Access states of people who bought the course (now or before): only they may review it. */
export const REVIEWER_STATES = ['owned', 'expiring', 'expired'] as const

export function canReview(accessState: string | undefined): boolean {
  return (REVIEWER_STATES as readonly string[]).includes(accessState ?? '')
}

export const REVIEW_MIN = 20
export const REVIEW_MAX = 1000

/** The first problem with a review, or `null`. */
export function reviewProblem(input: ReviewInput): string | null {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)
    return 'Choose 1 to 5 stars.'
  const length = input.text.trim().length
  if (length < REVIEW_MIN) return `Write at least ${REVIEW_MIN} characters about the course.`
  if (length > REVIEW_MAX) return `Keep the review under ${REVIEW_MAX} characters.`
  if (/https?:\/\/|www\./i.test(input.text)) return 'Links are not allowed in reviews.'
  return null
}

export function summarize(reviews: readonly Review[]): ReviewSummary {
  const byStars: ReviewSummary['byStars'] = [0, 0, 0, 0, 0]
  for (const r of reviews) {
    const i = 5 - r.rating
    byStars[i] = (byStars[i] ?? 0) + 1
  }
  const count = reviews.length
  const average = count === 0 ? 0 : reviews.reduce((sum, r) => sum + r.rating, 0) / count
  return { average: Math.round(average * 10) / 10, count, byStars }
}
