/** One plan in the cart. Only ids are kept: the price is always read again from the catalogue. */
export type CartItem = {
  priceId: string
  /** One plan per product: adding another plan of the same product replaces this one. */
  productId: string
  addedAt: string
}

/** Carts and wishlists by owner: a user id, or `guest` for a visitor (merged at login). */
export type OwnerKey = string

export const GUEST: OwnerKey = 'guest'
