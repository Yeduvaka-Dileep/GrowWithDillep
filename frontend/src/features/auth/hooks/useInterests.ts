import { useCallback } from 'react'

import { useAppDispatch, useAppSelector } from '@/store'

import {
  GUEST_GOALS_KEY,
  guestInterestsChosen,
  selectGuestInterests,
} from '../store/guestGoalsSlice'
import { useAuth } from './useAuth'

/**
 * What the viewer is preparing for (catalogue category ids), for personalisation: the signed-in
 * learner's profile goals, or the goals a visitor picked on the homepage. Empty = no preference.
 */
export function useInterests() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const guestInterests = useAppSelector(selectGuestInterests)
  const interests = user ? user.profile.interests : guestInterests

  /** Visitors only; signed-in learners change their goals on the profile page. */
  const chooseGuestInterests = useCallback(
    (next: string[]) => {
      try {
        localStorage.setItem(GUEST_GOALS_KEY, JSON.stringify(next))
      } catch {
        // Private mode or storage full: the choice still applies for this visit.
      }
      dispatch(guestInterestsChosen(next))
    },
    [dispatch],
  )

  return { interests, guestInterests, isGuest: !user, chooseGuestInterests }
}
