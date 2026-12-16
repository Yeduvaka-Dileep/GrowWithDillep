import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { useAppSelector } from '@/store'

import { selectCurrentUser } from '../store/authSlice'

/**
 * Visitors may look at every page, but **every action button** (buy, add to cart, wishlist, remind
 * me, download, print, copy a prompt, write a review…) first needs an account. `requireLogin()`
 * returns the signed-in user's id, or sends the visitor to `/login?next=<this page>` and returns
 * `null`; after logging in they come back to the same page.
 *
 * `guard(fn)` wraps an event handler the same way: `onClick={guard(() => addToCart())}`.
 */
export function useRequireLogin() {
  const user = useAppSelector(selectCurrentUser)
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()

  const requireLogin = useCallback((): string | null => {
    if (user) return user.id
    void navigate(`/login?next=${encodeURIComponent(pathname + search + hash)}`)
    return null
  }, [user, navigate, pathname, search, hash])

  const guard = useCallback(
    <A extends unknown[]>(handler: (...args: A) => void) =>
      (...args: A) => {
        if (requireLogin()) handler(...args)
      },
    [requireLogin],
  )

  return { requireLogin, guard, isSignedIn: user !== null }
}
