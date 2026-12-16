import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { rootReducer } from '@/store'

/**
 * Goals a visitor picked before signing up ("What are you preparing for?" on the homepage). They
 * personalise the site for visitors and pre-fill the goals step after sign-up. Client state: kept
 * in this browser (`localStorage`), never sent anywhere until the visitor creates an account.
 */
export type GuestGoalsState = { interests: string[] }

export const GUEST_GOALS_KEY = 'guest_interests'

function load(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(GUEST_GOALS_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

export const guestGoalsSlice = createSlice({
  name: 'guestGoals',
  initialState: (): GuestGoalsState => ({ interests: load() }),
  reducers: {
    guestInterestsChosen: (state, action: PayloadAction<string[]>) => {
      state.interests = action.payload
    },
  },
  selectors: {
    selectGuestInterests: (state) => state.interests,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof guestGoalsSlice> {}
}

const injected = guestGoalsSlice.injectInto(rootReducer)

export const { selectGuestInterests } = injected.selectors
export const { guestInterestsChosen } = guestGoalsSlice.actions
