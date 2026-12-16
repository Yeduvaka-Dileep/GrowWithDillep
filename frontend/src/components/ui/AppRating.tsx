import { Rating, type RatingProps } from '@mui/material'

export type AppRatingProps = RatingProps

/**
 * Star rating. Read-only stars need a text alternative: pass `readOnly` with an `aria-label`
 * ("4 out of 5 stars"). As an input, give it a `name` and a visible label next to it.
 */
export function AppRating(props: AppRatingProps) {
  return <Rating {...props} />
}
