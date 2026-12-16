import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined'
import { useState } from 'react'
import { useSearchParams } from 'react-router'

import { EmptyState } from '@/components/feedback'
import { AppTabs, Box, Stack } from '@/components/ui'
import { hasPermission, useAuth } from '@/features/auth'
import { selectReviews, type Review, type ReviewStatus } from '@/features/reviews'
import { useDocumentTitle } from '@/hooks'
import { useAppSelector } from '@/store'

import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { ReviewModerationCard } from '../components/engagement/ReviewModerationCard'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { deleteReview } from '../store/commands/engagementCommands'

const TABS: readonly ReviewStatus[] = ['pending', 'approved', 'rejected']
const TAB_LABEL: Record<ReviewStatus, string> = {
  pending: 'Waiting',
  approved: 'Published',
  rejected: 'Rejected',
}

/** Learners' reviews: approve or reject, reply in public, and put the best ones on the homepage. */
export function ReviewsAdminPage() {
  useDocumentTitle('Reviews')
  const reviews = useAppSelector(selectReviews)
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t === params.get('status')) ?? 'pending'
  const [deleting, setDeleting] = useState<Review | null>(null)
  const remove = useAdminCommand(deleteReview, 'Review deleted.')
  const list = reviews.filter((r) => r.status === tab)

  return (
    <AdminPage width="narrow">
      <AdminPageHeader
        title="Reviews"
        subtitle="Only learners who bought a course can review it. Nothing is public until you approve it."
      />
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <AppTabs<ReviewStatus>
          aria-label="Review status"
          value={tab}
          onChange={(v) => setParams(v === 'pending' ? {} : { status: v }, { replace: true })}
          tabs={TABS.map((t) => ({
            value: t,
            label: `${TAB_LABEL[t]} (${reviews.filter((r) => r.status === t).length})`,
          }))}
        />
      </Box>
      {list.length === 0 ? (
        <EmptyState
          icon={<RateReviewOutlinedIcon />}
          title="Nothing here"
          description={
            tab === 'pending' ? 'No reviews are waiting. Well done!' : 'No reviews in this list.'
          }
        />
      ) : (
        <Stack spacing={2}>
          {list.map((review) => (
            <ReviewModerationCard
              key={review.id}
              review={review}
              canPromote={hasPermission(user, 'site.write')}
              onDelete={() => setDeleting(review)}
            />
          ))}
        </Stack>
      )}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this review?"
        message="It disappears from the course page. The learner can write a new one."
        confirmLabel="Delete review"
        destructive
        loading={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting && (await remove.mutateAsync({ id: deleting.id })).ok) setDeleting(null)
        }}
      />
    </AdminPage>
  )
}
