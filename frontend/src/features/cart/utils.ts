import type { CartItem } from './types'

/** Most plans a cart may hold (keeps one payment reasonable). */
export const MAX_CART_ITEMS = 10

/**
 * Adds a plan. One plan per product: a plan of a product already in the cart replaces it (the
 * learner changed their mind about the length). Returns the new list.
 */
export function addItem(items: readonly CartItem[], item: CartItem): CartItem[] {
  const others = items.filter((i) => i.productId !== item.productId)
  return [...others, item].slice(-MAX_CART_ITEMS)
}

/** A visitor's cart joins the user's at login; for the same product the newer choice wins. */
export function mergeItems(userItems: readonly CartItem[], guestItems: readonly CartItem[]) {
  return [...userItems, ...guestItems]
    .sort((a, b) => Date.parse(a.addedAt) - Date.parse(b.addedAt))
    .reduce<CartItem[]>((all, item) => addItem(all, item), [])
}

export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]
}
