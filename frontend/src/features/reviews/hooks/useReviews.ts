import { useMemo } from 'react'

import { useAuth } from '@/features/auth'
import { useAsyncMutation } from '@/hooks'
import { useServerQuery } from '@/api/useServerQuery'
import type { QueryResult } from '@/lib/query'
import { useAppDispatch, useAppSelector } from '@/store'

import { selectReviews, submitReview } from '../store/reviewsSlice'
import type { Review, ReviewInput, ReviewSummary } from '../types'
import { summarize } from '../utils'

/** Approved reviews of a course (newest first), their summary, and the viewer's own review. */
export function useCourseReviews(
  courseId: string,
): QueryResult<Review[]> & { summary: ReviewSummary; mine: Review | undefined } {
  const all = useAppSelector(selectReviews)
  const { user } = useAuth()
  const approved = useMemo(
    () =>
      all
        .filter((r) => r.courseId === courseId && r.status === 'approved')
        .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [all, courseId],
  )
  const mine = all.find((r) => r.courseId === courseId && r.userId === user?.id)
  return { ...useServerQuery(approved), summary: summarize(approved), mine }
}

export function useSubmitReview() {
  const dispatch = useAppDispatch()
  return useAsyncMutation((input: ReviewInput) => dispatch(submitReview(input)).unwrap())
}
