import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'

import { AppIconButton, notify, type AppIconButtonProps } from '@/components/ui'
import { useRequireLogin } from '@/features/auth'

import { useWishlist } from '../hooks/useCart'

export type WishlistButtonProps = Omit<
  AppIconButtonProps,
  'onClick' | 'aria-label' | 'children'
> & {
  courseId: string
  courseTitle: string
}

/** Heart toggle: save a course for later (e.g. until a sale). Visitors go to log in first. */
export function WishlistButton({ courseId, courseTitle, ...rest }: WishlistButtonProps) {
  const wishlist = useWishlist()
  const saved = wishlist.has(courseId)
  const { guard } = useRequireLogin()
  return (
    <AppIconButton
      aria-label={saved ? `Remove ${courseTitle} from wishlist` : `Save ${courseTitle} to wishlist`}
      aria-pressed={saved}
      color={saved ? 'error' : 'default'}
      {...rest}
      onClick={guard(() => {
        wishlist.toggle(courseId)
        notify.info(saved ? 'Removed from your wishlist.' : 'Saved to your wishlist.')
      })}
    >
      {saved ? <FavoriteIcon /> : <FavoriteBorderIcon />}
    </AppIconButton>
  )
}
