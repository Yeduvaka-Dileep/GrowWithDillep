import { describe, expect, it } from 'vitest'

import { MOCK_REVIEWS } from '@/test/fixtures/mockReviews'
import { canReview, reviewProblem, summarize } from './utils'

const input = {
  courseId: 'c',
  courseTitle: 'C',
  rating: 5,
  text: 'Clear lessons and very useful mock tests.',
}

describe('reviews', () => {
  it('lets only buyers (current or past) review', () => {
    expect(canReview('owned')).toBe(true)
    expect(canReview('expired')).toBe(true)
    expect(canReview('preview')).toBe(false)
    expect(canReview('admin')).toBe(false)
    expect(canReview(undefined)).toBe(false)
  })

  it('checks stars, length and links', () => {
    expect(reviewProblem(input)).toBeNull()
    expect(reviewProblem({ ...input, rating: 0 })).toBe('Choose 1 to 5 stars.')
    expect(reviewProblem({ ...input, text: 'Good' })).toMatch(/at least 20/)
    expect(reviewProblem({ ...input, text: 'Great course, see www.spam.example for more' })).toBe(
      'Links are not allowed in reviews.',
    )
  })

  it('summarises ratings', () => {
    const approved = MOCK_REVIEWS.filter(
      (r) => r.courseId === 'crs_ssc_cgl' && r.status === 'approved',
    )
    expect(summarize(approved)).toEqual({ average: 4.5, count: 2, byStars: [1, 1, 0, 0, 0] })
    expect(summarize([]).average).toBe(0)
  })
})
