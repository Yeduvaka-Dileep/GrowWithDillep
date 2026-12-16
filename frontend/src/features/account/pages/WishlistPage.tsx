import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'

import { EmptyState, QueryView } from '@/components/feedback'
import { PageHeader } from '@/components/layout'
import { AppButton, AppText } from '@/components/ui'
import { useWishlist } from '@/features/cart'
import { CourseGrid, useCoursesByIds } from '@/features/catalog'
import { useDocumentTitle } from '@/hooks'
import { pluralize } from '@/lib/format'

/** `/account/wishlist`: courses saved for later (tap the heart to remove). */
export function WishlistPage() {
  useDocumentTitle('Wishlist')
  const wishlist = useWishlist()
  const query = useCoursesByIds(wishlist.ids)
  return (
    <>
      <PageHeader
        title="Wishlist"
        subtitle="Courses you saved for later. We tell you when one of them has an offer."
      />
      <QueryView
        query={query}
        isEmpty={(courses) => courses.length === 0}
        empty={
          <EmptyState
            icon={<FavoriteBorderIcon fontSize="inherit" />}
            title="Nothing saved yet"
            description="Tap the heart on a course to save it here."
            action={
              <AppButton variant="contained" to="/courses">
                Browse courses
              </AppButton>
            }
          />
        }
      >
        {(courses) => (
          <>
            <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }} role="status">
              {pluralize(courses.length, 'course')}
            </AppText>
            <CourseGrid courses={courses} />
          </>
        )}
      </QueryView>
    </>
  )
}
