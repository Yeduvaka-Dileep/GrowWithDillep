import { createSlice, type WithSlice } from '@reduxjs/toolkit'

import { api } from '@/api/http'
import {
  latestServerData,
  refreshServerData,
  serverDataLoaded,
  type ServerData,
} from '@/api/serverData'
import { toErrorMessage } from '@/lib/errors'
import { createAppAsyncThunk, rootReducer } from '@/store'

import type { Review, ReviewInput } from '../types'
import { reviewProblem } from '../utils'

/**
 * Reviews from `/bootstrap`: approved ones and the learner's own (`reviews`), or every review for
 * staff with `content.write` (`admin.reviews`, the moderation queue).
 */
export type ReviewsState = { items: Review[] }

const fromServer = (data: ServerData | null): ReviewsState => ({
  items: ((data?.admin?.reviews ?? data?.reviews) as Review[] | undefined) ?? [],
})

export const reviewsSlice = createSlice({
  name: 'reviews',
  initialState: () => fromServer(latestServerData()),
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(serverDataLoaded, (_state, action) => fromServer(action.payload))
  },
  selectors: { selectReviews: (state) => state.items },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof reviewsSlice> {}
}

const injected = reviewsSlice.injectInto(rootReducer)

export const { selectReviews } = injected.selectors

/**
 * Learner submits or edits their review (`PUT /courses/:id/reviews/me`). The server checks that
 * they bought the course and sends it to the approval queue.
 */
export const submitReview = createAppAsyncThunk(
  'reviews/submit',
  async (input: ReviewInput, { dispatch, rejectWithValue }) => {
    const problem = reviewProblem(input)
    if (problem) return rejectWithValue(problem)
    try {
      const review = await api.put<Review>(
        `/courses/${encodeURIComponent(input.courseId)}/reviews/me`,
        { rating: input.rating, text: input.text.trim() },
      )
      await dispatch(refreshServerData())
      return review
    } catch (error) {
      return rejectWithValue(toErrorMessage(error))
    }
  },
)
