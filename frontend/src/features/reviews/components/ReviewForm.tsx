import { useState } from 'react'

import { AppButton, AppRating, AppText, AppTextField, notify, Stack } from '@/components/ui'

import { useSubmitReview } from '../hooks/useReviews'
import type { Review } from '../types'
import { REVIEW_MAX, reviewProblem } from '../utils'

/** Write or edit your review. It is published after staff approve it. */
export function ReviewForm({
  courseId,
  courseTitle,
  existing,
  onDone,
}: {
  courseId: string
  courseTitle: string
  existing?: Review
  onDone: () => void
}) {
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [text, setText] = useState(existing?.text ?? '')
  const [error, setError] = useState<string | null>(null)
  const submit = useSubmitReview()

  const save = async () => {
    const input = { courseId, courseTitle, rating, text }
    const problem = reviewProblem(input)
    if (problem) {
      setError(problem)
      return
    }
    try {
      await submit.mutateAsync(input)
      notify.success('Thanks! Your review will appear after a quick check.')
      onDone()
    } catch (e) {
      setError(typeof e === 'string' ? e : 'Could not save your review. Try again.')
    }
  }

  return (
    <Stack
      spacing={2}
      component="form"
      noValidate
      onSubmit={(e) => (e.preventDefault(), void save())}
    >
      <div>
        <AppText variant="subtitle2" id="review-rating-label">
          Your rating
        </AppText>
        <AppRating
          name="review-rating"
          value={rating || null}
          onChange={(_, value) => setRating(value ?? 0)}
          size="large"
          aria-labelledby="review-rating-label"
        />
      </div>
      <AppTextField
        label="Your review"
        multiline
        minRows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={error !== null}
        helperText={error ?? `What helped you most? ${text.trim().length}/${REVIEW_MAX}`}
        slotProps={{ htmlInput: { maxLength: REVIEW_MAX } }}
      />
      <Stack direction="row" spacing={1}>
        <AppButton type="submit" variant="contained" loading={submit.isPending}>
          {existing ? 'Update review' : 'Submit review'}
        </AppButton>
        <AppButton onClick={onDone}>Cancel</AppButton>
      </Stack>
    </Stack>
  )
}
