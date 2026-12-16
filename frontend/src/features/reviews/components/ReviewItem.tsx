import { AppAvatar, AppRating, AppText, Box, Stack } from '@/components/ui'
import { formatDate } from '@/lib/format'

import type { Review } from '../types'

export function ReviewItem({ review }: { review: Review }) {
  return (
    <Stack component="article" spacing={1} sx={{ py: 2, borderBottom: 1, borderColor: 'divider' }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <AppAvatar
          name={review.userName}
          sx={{ width: 36, height: 36, bgcolor: 'secondary.main' }}
        />
        <div>
          <AppText variant="subtitle2" component="h3">
            {review.userName}
          </AppText>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <AppRating
              readOnly
              size="small"
              value={review.rating}
              aria-label={`${review.rating} out of 5 stars`}
            />
            <AppText variant="caption" color="text.secondary">
              {formatDate(review.createdAt)} · Verified purchase
            </AppText>
          </Stack>
        </div>
      </Stack>
      <AppText sx={{ whiteSpace: 'pre-line' }}>{review.text}</AppText>
      {review.reply ? (
        <Box sx={{ pl: 2, borderLeft: 3, borderColor: 'primary.main' }}>
          <AppText variant="caption" color="text.secondary">
            Reply from the team
          </AppText>
          <AppText variant="body2">{review.reply}</AppText>
        </Box>
      ) : null}
    </Stack>
  )
}
