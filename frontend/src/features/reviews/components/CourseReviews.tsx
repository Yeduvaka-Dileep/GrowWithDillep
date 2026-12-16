import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined'
import { useState } from 'react'

import { PageSection } from '@/components/layout'
import {
  AppAlert,
  AppButton,
  AppLinearProgress,
  AppPaper,
  AppRating,
  AppText,
  Box,
  Stack,
} from '@/components/ui'

import { useCourseReviews } from '../hooks/useReviews'
import { ReviewForm } from './ReviewForm'
import { ReviewItem } from './ReviewItem'

const PAGE = 5

export type CourseReviewsProps = {
  courseId: string
  courseTitle: string
  /** Bought the course (now or before): may write a review. */
  canReview: boolean
}

/** "Learner reviews" on a course page: summary, approved reviews and the buyer's own review. */
export function CourseReviews({ courseId, courseTitle, canReview }: CourseReviewsProps) {
  const { data: reviews = [], summary, mine } = useCourseReviews(courseId)
  const [writing, setWriting] = useState(false)
  const [shown, setShown] = useState(PAGE)

  return (
    <PageSection title="Learner reviews" id="reviews">
      <Stack spacing={2}>
        {summary.count > 0 ? (
          <AppPaper
            variant="outlined"
            sx={{ p: 2, display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}
          >
            <Box sx={{ textAlign: 'center' }}>
              <AppText variant="h3" component="p" sx={{ fontWeight: 800 }}>
                {summary.average.toFixed(1)}
              </AppText>
              <AppRating
                readOnly
                precision={0.5}
                value={summary.average}
                aria-label={`Average ${summary.average} out of 5 stars`}
              />
              <AppText variant="caption" color="text.secondary" component="p">
                {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
              </AppText>
            </Box>
            <Stack
              spacing={0.5}
              sx={{ flexGrow: 1, minWidth: 200 }}
              aria-label="Ratings by stars"
              role="list"
            >
              {summary.byStars.map((n, i) => (
                <Stack
                  key={5 - i}
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: 'center' }}
                  role="listitem"
                >
                  <AppText variant="caption" sx={{ width: 48 }}>
                    {5 - i} stars
                  </AppText>
                  <AppLinearProgress
                    variant="determinate"
                    value={summary.count ? (n / summary.count) * 100 : 0}
                    aria-label={`${5 - i} stars: ${n}`}
                    sx={{ flexGrow: 1, height: 8, borderRadius: 1 }}
                  />
                  <AppText variant="caption" sx={{ width: 20 }}>
                    {n}
                  </AppText>
                </Stack>
              ))}
            </Stack>
          </AppPaper>
        ) : (
          <AppText color="text.secondary">
            No reviews yet{canReview ? ' — be the first to share how it helped you.' : '.'}
          </AppText>
        )}

        {mine && !writing ? (
          <AppAlert severity={mine.status === 'rejected' ? 'warning' : 'info'}>
            {mine.status === 'pending'
              ? 'Your review is waiting for approval.'
              : mine.status === 'approved'
                ? 'Your review is published. Thank you!'
                : 'Your review was not published. You can edit it and send it again.'}
          </AppAlert>
        ) : null}
        {canReview && !writing ? (
          <AppButton
            variant="outlined"
            startIcon={<RateReviewOutlinedIcon />}
            onClick={() => setWriting(true)}
            sx={{ alignSelf: 'flex-start' }}
          >
            {mine ? 'Edit your review' : 'Write a review'}
          </AppButton>
        ) : null}
        {writing ? (
          <AppPaper variant="outlined" sx={{ p: 2 }}>
            <ReviewForm
              courseId={courseId}
              courseTitle={courseTitle}
              existing={mine}
              onDone={() => setWriting(false)}
            />
          </AppPaper>
        ) : null}

        <div>
          {reviews.slice(0, shown).map((review) => (
            <ReviewItem key={review.id} review={review} />
          ))}
        </div>
        {reviews.length > shown ? (
          <AppButton onClick={() => setShown((n) => n + PAGE)} sx={{ alignSelf: 'flex-start' }}>
            Show more reviews
          </AppButton>
        ) : null}
      </Stack>
    </PageSection>
  )
}
