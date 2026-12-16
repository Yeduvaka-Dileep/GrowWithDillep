/** Public API of the reviews feature (course reviews and their moderation). */
export { CourseReviews, type CourseReviewsProps } from './components/CourseReviews'
export { useCourseReviews } from './hooks/useReviews'
export { selectReviews, submitReview } from './store/reviewsSlice'
export type { Review, ReviewStatus, ReviewSummary } from './types'
export { canReview, reviewProblem, summarize } from './utils'
