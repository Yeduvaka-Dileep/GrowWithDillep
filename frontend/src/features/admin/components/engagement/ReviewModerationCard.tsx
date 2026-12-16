import { useState } from 'react'

import {
  AppButton,
  AppCard,
  AppChip,
  AppRating,
  AppText,
  AppTextField,
  CardContent,
  Stack,
} from '@/components/ui'
import type { Review } from '@/features/reviews'
import { formatDate } from '@/lib/format'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import {
  moderateReview,
  promoteReview,
  replyToReview,
} from '../../store/commands/engagementCommands'

const STATUS = {
  pending: { label: 'Waiting', color: 'warning' },
  approved: { label: 'Published', color: 'success' },
  rejected: { label: 'Rejected', color: 'default' },
} as const

export function ReviewModerationCard({
  review,
  canPromote,
  onDelete,
}: {
  review: Review
  canPromote: boolean
  onDelete: () => void
}) {
  const [reply, setReply] = useState(review.reply ?? '')
  const moderate = useAdminCommand(moderateReview, (_, arg) =>
    arg.status === 'approved' ? 'Review published.' : 'Review rejected.',
  )
  const saveReply = useAdminCommand(replyToReview, 'Reply saved.')
  const promote = useAdminCommand(promoteReview, 'Added to the homepage testimonials.')
  const status = STATUS[review.status]

  return (
    <AppCard component="article">
      <CardContent>
        <Stack spacing={1.5}>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <AppText variant="subtitle2" sx={{ flexGrow: 1 }}>
              {review.userName} on {review.courseTitle}
            </AppText>
            <AppChip size="small" color={status.color} label={status.label} />
            {review.promoted ? (
              <AppChip size="small" color="secondary" label="On homepage" />
            ) : null}
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <AppRating
              readOnly
              size="small"
              value={review.rating}
              aria-label={`${review.rating} out of 5 stars`}
            />
            <AppText variant="caption" color="text.secondary">
              {formatDate(review.createdAt)}
              {review.moderatedBy ? ` · checked by ${review.moderatedBy}` : ''}
            </AppText>
          </Stack>
          <AppText sx={{ whiteSpace: 'pre-line' }}>{review.text}</AppText>
          <AppTextField
            size="small"
            label="Public reply (optional)"
            multiline
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            {review.status !== 'approved' ? (
              <AppButton
                size="small"
                variant="contained"
                color="success"
                loading={moderate.isPending}
                onClick={() => void moderate.mutateAsync({ id: review.id, status: 'approved' })}
              >
                Approve
              </AppButton>
            ) : null}
            {review.status !== 'rejected' ? (
              <AppButton
                size="small"
                variant="outlined"
                loading={moderate.isPending}
                onClick={() => void moderate.mutateAsync({ id: review.id, status: 'rejected' })}
              >
                Reject
              </AppButton>
            ) : null}
            <AppButton
              size="small"
              disabled={reply === (review.reply ?? '')}
              loading={saveReply.isPending}
              onClick={() => void saveReply.mutateAsync({ id: review.id, reply })}
            >
              Save reply
            </AppButton>
            {canPromote && review.status === 'approved' && !review.promoted ? (
              <AppButton
                size="small"
                loading={promote.isPending}
                onClick={() => void promote.mutateAsync({ id: review.id })}
              >
                Add to homepage
              </AppButton>
            ) : null}
            <AppButton size="small" color="error" onClick={onDelete}>
              Delete
            </AppButton>
          </Stack>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
