import { createAction, createSlice, type WithSlice } from '@reduxjs/toolkit'

import { createAppAsyncThunk, rootReducer } from '@/store'

import { api } from './http'

/**
 * What `GET /api/v1/bootstrap` returns (backend/docs/api/bootstrap.md). Shared code knows no
 * feature types, so the parts are `unknown` here: each feature slice reads its own part with its
 * own types in `extraReducers` (`builder.addCase(serverDataLoaded, …)`).
 */
export type ServerData = {
  /** Changes whenever the server has something new for this user (`/bootstrap/version`). */
  version?: string
  site: Record<string, unknown>
  legalPages: unknown[]
  catalog: { categories: unknown[]; sections: unknown[]; courses: unknown[]; products: unknown[] }
  exams: unknown[]
  prompts: { categories: unknown[]; prompts: unknown[] }
  reviews: unknown[]
  /** `mock` = test mode (no money moves); `razorpay` = real payments. */
  payments: { provider: string }
  me: Record<string, unknown> | null
  admin: Record<string, unknown> | null
}

/** Every slice that holds server data replaces it from this action. */
export const serverDataLoaded = createAction<ServerData>('server/dataLoaded')

let latest: ServerData | null = null
let sequence = 0

/**
 * The last payload. Feature slices are injected lazily (with their route), so a slice injected
 * after the first load starts from this instead of an empty state.
 */
export function latestServerData(): ServerData | null {
  return latest
}

/** Tests load fixtures without a server. */
export function primeServerData(data: ServerData | null) {
  latest = data
}

/**
 * Loads `/bootstrap` and hands it to every slice. Called at start-up, after login and logout, and
 * after every change (admin commands, checkout, profile edits), so screens always show what the
 * server holds. A slower, older answer never overwrites a newer one.
 */
export const refreshServerData = createAppAsyncThunk(
  'server/refresh',
  async (_: void, { dispatch, rejectWithValue }) => {
    const ticket = ++sequence
    try {
      const data = await api.get<ServerData>('/bootstrap')
      if (ticket !== sequence) return false
      latest = data
      dispatch(serverDataLoaded(data))
      return true
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Could not load the site.')
    }
  },
)

export type ServerStatus = 'idle' | 'loading' | 'ready' | 'error'

type ServerState = { status: ServerStatus; error: string | null }

export const serverSlice = createSlice({
  name: 'server',
  initialState: (): ServerState => ({ status: latest ? 'ready' : 'idle', error: null }),
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(refreshServerData.pending, (state) => {
        if (state.status !== 'ready') state.status = 'loading'
      })
      .addCase(serverDataLoaded, (state) => {
        state.status = 'ready'
        state.error = null
      })
      .addCase(refreshServerData.rejected, (state, action) => {
        // Keep showing the last good data; only the first load fails visibly.
        if (state.status !== 'ready') state.status = 'error'
        state.error = action.payload ?? 'Could not load the site.'
      })
  },
  selectors: {
    selectServerStatus: (state) => state.status,
    selectServerError: (state) => state.error,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof serverSlice> {}
}

const injected = serverSlice.injectInto(rootReducer)

export const { selectServerStatus, selectServerError } = injected.selectors
