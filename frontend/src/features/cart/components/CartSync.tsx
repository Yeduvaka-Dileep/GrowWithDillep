import { useEffect } from 'react'

import { api } from '@/api/http'
import { useAuth } from '@/features/auth'
import { useAppDispatch, useAppSelector } from '@/store'

import {
  GUEST_CART_KEY,
  guestMerged,
  selectCarts,
  selectSavedCart,
  selectWishlists,
  userCartSaved,
} from '../store/cartSlice'
import { GUEST, type CartItem } from '../types'

const sameCart = (a: CartItem[], b: CartItem[]) =>
  a.length === b.length && a.every((item, i) => item.priceId === b[i]?.priceId)

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i])

/**
 * Keeps the visitor's cart in this browser and moves it into the user's cart at login; saves the
 * signed-in user's cart and wishlist to the server (`PUT /me/cart`, `PUT /me/wishlist`) whenever
 * they change. Rendered once by the site layout; renders nothing.
 */
export function CartSync() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const carts = useAppSelector(selectCarts)
  const wishlists = useAppSelector(selectWishlists)
  const saved = useAppSelector(selectSavedCart)
  const guestCart = carts[GUEST]
  const guestWishlist = wishlists[GUEST]

  useEffect(() => {
    try {
      localStorage.setItem(
        GUEST_CART_KEY,
        JSON.stringify({ cart: guestCart ?? [], wishlist: guestWishlist ?? [] }),
      )
    } catch {
      // Storage unavailable: the cart still works for this visit.
    }
  }, [guestCart, guestWishlist])

  // Merge only once the server data for this user has arrived.
  const ready = Boolean(user && saved.userId === user.id)
  const hasGuestItems = (guestCart?.length ?? 0) + (guestWishlist?.length ?? 0) > 0
  useEffect(() => {
    if (user && ready && hasGuestItems) dispatch(guestMerged({ userId: user.id }))
  }, [user, ready, hasGuestItems, dispatch])

  const userCart = user ? carts[user.id] : undefined
  useEffect(() => {
    if (!user || !ready || !userCart || sameCart(userCart, saved.cart)) return
    const items = userCart.map(({ priceId, addedAt }) => ({ priceId, addedAt }))
    api
      .put<CartItem[]>('/me/cart', { items })
      .then((cart) => dispatch(userCartSaved({ userId: user.id, cart })))
      .catch(() => dispatch(userCartSaved({ userId: user.id, cart: saved.cart })))
  }, [user, ready, userCart, saved.cart, dispatch])

  const userWishlist = user ? wishlists[user.id] : undefined
  useEffect(() => {
    if (!user || !ready || !userWishlist || sameIds(userWishlist, saved.wishlist)) return
    api
      .put<string[]>('/me/wishlist', { courseIds: userWishlist })
      .then((wishlist) => dispatch(userCartSaved({ userId: user.id, wishlist })))
      .catch(() => dispatch(userCartSaved({ userId: user.id, wishlist: saved.wishlist })))
  }, [user, ready, userWishlist, saved.wishlist, dispatch])

  return null
}
