import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { latestServerData, serverDataLoaded, type ServerData } from '@/api/serverData'
import { rootReducer } from '@/store'

import { GUEST, type CartItem, type OwnerKey } from '../types'
import { addItem, mergeItems, toggleId } from '../utils'

/**
 * Carts and wishlists, by owner. A visitor's (`guest`) is kept in this browser; a signed-in user's
 * lives on the server (`/me/cart`, `/me/wishlist`, loaded by `/bootstrap`) so it follows them across
 * devices. Changes show at once and `CartSync` saves them. Staff who may see users also get every
 * learner's cart (`admin.carts`, for abandoned carts).
 */
export type CartState = {
  carts: Record<OwnerKey, CartItem[]>
  wishlists: Record<OwnerKey, string[]>
  /** What the server last confirmed for the signed-in user (to know when to save). */
  saved: { userId: string | null; cart: CartItem[]; wishlist: string[] }
}

type MePart = { cart?: CartItem[]; wishlist?: string[] } | undefined

function fromServer(data: ServerData | null, guest: Pick<CartState, 'carts' | 'wishlists'>) {
  const me = data?.me as MePart
  const userId = (data?.me?.userId as string | undefined) ?? null
  const carts: Record<OwnerKey, CartItem[]> = {
    ...((data?.admin?.carts as Record<string, CartItem[]> | undefined) ?? {}),
    ...guest.carts,
  }
  const wishlists: Record<OwnerKey, string[]> = {
    ...((data?.admin?.wishlists as Record<string, string[]> | undefined) ?? {}),
    ...guest.wishlists,
  }
  const cart = me?.cart ?? []
  const wishlist = me?.wishlist ?? []
  if (userId) {
    carts[userId] = cart
    wishlists[userId] = wishlist
  }
  return { carts, wishlists, saved: { userId, cart, wishlist } }
}

export const GUEST_CART_KEY = 'guest_cart'

function loadGuest(): Pick<CartState, 'carts' | 'wishlists'> {
  try {
    const value = JSON.parse(localStorage.getItem(GUEST_CART_KEY) ?? 'null') as {
      cart?: CartItem[]
      wishlist?: string[]
    } | null
    return {
      carts: { [GUEST]: Array.isArray(value?.cart) ? value.cart : [] },
      wishlists: { [GUEST]: Array.isArray(value?.wishlist) ? value.wishlist : [] },
    }
  } catch {
    return { carts: { [GUEST]: [] }, wishlists: { [GUEST]: [] } }
  }
}

const initialState = (): CartState => fromServer(latestServerData(), loadGuest())

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    itemAdded: (state, action: PayloadAction<{ owner: OwnerKey; item: CartItem }>) => {
      const { owner, item } = action.payload
      state.carts[owner] = addItem(state.carts[owner] ?? [], item)
    },
    itemRemoved: (state, action: PayloadAction<{ owner: OwnerKey; priceId: string }>) => {
      const { owner, priceId } = action.payload
      state.carts[owner] = (state.carts[owner] ?? []).filter((i) => i.priceId !== priceId)
    },
    /** After a successful payment: the paid plans leave the cart. */
    itemsPurchased: (state, action: PayloadAction<{ owner: OwnerKey; priceIds: string[] }>) => {
      const { owner, priceIds } = action.payload
      state.carts[owner] = (state.carts[owner] ?? []).filter((i) => !priceIds.includes(i.priceId))
    },
    wishlistToggled: (state, action: PayloadAction<{ owner: OwnerKey; courseId: string }>) => {
      const { owner, courseId } = action.payload
      state.wishlists[owner] = toggleId(state.wishlists[owner] ?? [], courseId)
    },
    /** At login: the visitor's cart and wishlist join the user's, and the guest ones empty. */
    guestMerged: (state, action: PayloadAction<{ userId: string }>) => {
      const { userId } = action.payload
      state.carts[userId] = mergeItems(state.carts[userId] ?? [], state.carts[GUEST] ?? [])
      const wishlist = new Set([
        ...(state.wishlists[userId] ?? []),
        ...(state.wishlists[GUEST] ?? []),
      ])
      state.wishlists[userId] = [...wishlist]
      state.carts[GUEST] = []
      state.wishlists[GUEST] = []
    },
    /** The server saved the user's cart or wishlist (its answer is the truth). */
    userCartSaved: (
      state,
      action: PayloadAction<{ userId: string; cart?: CartItem[]; wishlist?: string[] }>,
    ) => {
      const { userId, cart, wishlist } = action.payload
      if (state.saved.userId !== userId) return
      if (cart) {
        state.carts[userId] = cart
        state.saved.cart = cart
      }
      if (wishlist) {
        state.wishlists[userId] = wishlist
        state.saved.wishlist = wishlist
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (state, action) =>
      fromServer(action.payload, {
        carts: { [GUEST]: state.carts[GUEST] ?? [] },
        wishlists: { [GUEST]: state.wishlists[GUEST] ?? [] },
      }),
    )
  },
  selectors: {
    selectSavedCart: (state) => state.saved,
    selectCarts: (state) => state.carts,
    selectWishlists: (state) => state.wishlists,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof cartSlice> {}
}

const injected = cartSlice.injectInto(rootReducer)

export const { selectCarts, selectWishlists, selectSavedCart } = injected.selectors
export const {
  itemAdded,
  itemRemoved,
  itemsPurchased,
  wishlistToggled,
  guestMerged,
  userCartSaved,
} = cartSlice.actions
