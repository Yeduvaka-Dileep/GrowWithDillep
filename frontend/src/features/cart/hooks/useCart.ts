import { useCallback } from 'react'

import { useAuth } from '@/features/auth'
import { useAppDispatch, useAppSelector } from '@/store'

import {
  itemAdded,
  itemRemoved,
  itemsPurchased,
  selectCarts,
  selectWishlists,
  wishlistToggled,
} from '../store/cartSlice'
import { GUEST, type CartItem } from '../types'

const EMPTY_ITEMS: CartItem[] = []
const EMPTY_IDS: string[] = []

/** Whose cart: the signed-in user, or this browser's visitor. */
function useOwner() {
  const { user } = useAuth()
  return user?.id ?? GUEST
}

/**
 * The viewer's cart (plans to buy). Client-side for visitors; the server's `/me/cart` for users in
 * the real app. Prices are never stored: the cart page reads them from the catalogue.
 */
export function useCart() {
  const owner = useOwner()
  const dispatch = useAppDispatch()
  const items = useAppSelector(selectCarts)[owner] ?? EMPTY_ITEMS
  const add = useCallback(
    (priceId: string, productId: string) =>
      dispatch(
        itemAdded({ owner, item: { priceId, productId, addedAt: new Date().toISOString() } }),
      ),
    [dispatch, owner],
  )
  const remove = useCallback(
    (priceId: string) => dispatch(itemRemoved({ owner, priceId })),
    [dispatch, owner],
  )
  const purchased = useCallback(
    (priceIds: string[]) => dispatch(itemsPurchased({ owner, priceIds })),
    [dispatch, owner],
  )
  return {
    items,
    count: items.length,
    has: (priceId: string) => items.some((i) => i.priceId === priceId),
    hasProduct: (productId: string) => items.some((i) => i.productId === productId),
    add,
    remove,
    purchased,
  }
}

/** Courses the viewer saved for later. */
export function useWishlist() {
  const owner = useOwner()
  const dispatch = useAppDispatch()
  const ids = useAppSelector(selectWishlists)[owner] ?? EMPTY_IDS
  const toggle = useCallback(
    (courseId: string) => dispatch(wishlistToggled({ owner, courseId })),
    [dispatch, owner],
  )
  return { ids, count: ids.length, has: (courseId: string) => ids.includes(courseId), toggle }
}
