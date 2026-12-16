import { createSlice, type PayloadAction, type WithSlice } from '@reduxjs/toolkit'

import { api, getAccessToken, refreshAccessToken, setAccessToken } from '@/api/http'
import { refreshServerData } from '@/api/serverData'
import { toErrorMessage } from '@/lib/errors'
import { createAppAsyncThunk, rootReducer } from '@/store'

import { withSealedPasswords } from '../sealPasswords'
import type {
  AuthSession,
  AuthStatus,
  LoginInput,
  PasswordChange,
  ProfileUpdate,
  RegisterInput,
  User,
} from '../types'

export type AuthState = {
  status: AuthStatus
  user: User | null
  /** A staff login waiting for its 2FA code (`/auth/2fa/verify`). */
  challengeId: string | null
}

const initialState: AuthState = { status: 'unknown', user: null, challengeId: null }

/** What `/auth/login` answers: a session, or a request for the staff member's 2FA code. */
type LoginAnswer = AuthSession | { twoFactorRequired: true; challengeId: string }

/** Keeps the token in the API client (memory only, FRONTEND_RULES §17), then reloads the data. */
const startSession = createAppAsyncThunk(
  'auth/startSession',
  async (session: AuthSession, { dispatch }) => {
    setAccessToken(session.accessToken)
    await dispatch(refreshServerData())
    return session.user
  },
)

/**
 * Startup: the refresh cookie (if any) gives a new access token and the user. A token already in
 * memory (signed in a moment ago) is used as it is.
 */
export const restoreSession = createAppAsyncThunk(
  'auth/restoreSession',
  async (_: void, { dispatch }) => {
    if (getAccessToken() || (await refreshAccessToken())) {
      try {
        const user = await api.get<User>('/me')
        await dispatch(refreshServerData())
        return user
      } catch {
        setAccessToken(null)
      }
    }
    await dispatch(refreshServerData())
    return null
  },
)

export const login = createAppAsyncThunk(
  'auth/login',
  async (input: LoginInput, { dispatch, rejectWithValue }) => {
    try {
      const answer = await api.post<LoginAnswer>('/auth/login', await withSealedPasswords(input))
      if ('twoFactorRequired' in answer) return { user: null, challengeId: answer.challengeId }
      return { user: await dispatch(startSession(answer)).unwrap(), challengeId: null }
    } catch (error) {
      return rejectWithValue(toErrorMessage(error))
    }
  },
)

/** Second step of a staff login: the 6-digit code (or a recovery code). */
export const verifyTwoFactor = createAppAsyncThunk(
  'auth/verifyTwoFactor',
  async (code: string, { getState, dispatch, rejectWithValue }) => {
    const challengeId = getState().auth?.challengeId
    if (!challengeId) return rejectWithValue('Please log in again.')
    try {
      const session = await api.post<AuthSession>('/auth/2fa/verify', { challengeId, code })
      return await dispatch(startSession(session)).unwrap()
    } catch (error) {
      return rejectWithValue(toErrorMessage(error))
    }
  },
)

export const register = createAppAsyncThunk(
  'auth/register',
  async (input: RegisterInput, { dispatch, rejectWithValue }) => {
    try {
      const session = await api.post<AuthSession>('/auth/register', {
        ...(await withSealedPasswords(input)),
        acceptTerms: true,
      })
      return await dispatch(startSession(session)).unwrap()
    } catch (error) {
      return rejectWithValue(toErrorMessage(error))
    }
  },
)

/** After Google sign-in the server set the refresh cookie: turn it into a session. */
export const completeExternalLogin = createAppAsyncThunk(
  'auth/completeExternalLogin',
  async (_: void, { dispatch, rejectWithValue }) => {
    const user = await dispatch(restoreSession()).unwrap()
    return user ?? rejectWithValue('Sign-in did not finish. Please try again.')
  },
)

/** `PATCH /me`: name, phone, email and the learner profile (goals, photo). */
export const updateProfile = createAppAsyncThunk(
  'auth/updateProfile',
  async (update: ProfileUpdate, { dispatch, rejectWithValue }) => {
    try {
      const user = await api.patch<User>('/me', await withSealedPasswords(update))
      void dispatch(refreshServerData())
      return user
    } catch (error) {
      return rejectWithValue(toErrorMessage(error))
    }
  },
)

/** `POST /me/avatar`: the photo is stored by the server, which returns the user. */
export const uploadAvatar = createAppAsyncThunk(
  'auth/uploadAvatar',
  async (file: File, { rejectWithValue }) => {
    const form = new FormData()
    form.append('file', file)
    try {
      return await api.upload<User>('/me/avatar', form)
    } catch (error) {
      return rejectWithValue(toErrorMessage(error))
    }
  },
)

export const changePassword = createAppAsyncThunk(
  'auth/changePassword',
  async (input: PasswordChange, { rejectWithValue }) => {
    try {
      await api.post<User>('/me/password', await withSealedPasswords(input))
    } catch (error) {
      return rejectWithValue(toErrorMessage(error))
    }
  },
)

export const logout = createAppAsyncThunk('auth/logout', async (_: void, { dispatch }) => {
  try {
    await api.post('/auth/logout')
  } finally {
    setAccessToken(null)
    void dispatch(refreshServerData())
  }
})

const signedIn = (state: AuthState, user: User) => {
  state.status = 'authenticated'
  state.user = user
  state.challengeId = null
}

const signedOut = (state: AuthState) => {
  state.status = 'anonymous'
  state.user = null
  state.challengeId = null
}

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** The API client calls this when a refresh fails (401 after retry). */
    sessionExpired: signedOut,
    /** Tests start signed in (the API client holds the token). */
    userSignedIn: (state, action: PayloadAction<User>) => signedIn(state, action.payload),
    /** Google sign-in of a staff account with two-step codes: `/login?challenge=…`. */
    twoFactorRequested: (state, action: PayloadAction<string>) => {
      state.challengeId = action.payload
    },
    /** Back from the 2FA step to the password form. */
    twoFactorCancelled: (state) => {
      state.challengeId = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        if (action.payload) signedIn(state, action.payload)
        else signedOut(state)
      })
      .addCase(restoreSession.rejected, signedOut)
      .addCase(login.fulfilled, (state, action) => {
        if (action.payload.user) signedIn(state, action.payload.user)
        else state.challengeId = action.payload.challengeId
      })
      .addCase(verifyTwoFactor.fulfilled, (state, action) => signedIn(state, action.payload))
      .addCase(register.fulfilled, (state, action) => signedIn(state, action.payload))
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload
      })
      .addCase(uploadAvatar.fulfilled, (state, action) => {
        state.user = action.payload
      })
      // Log out locally even if the server call fails.
      .addCase(logout.fulfilled, signedOut)
      .addCase(logout.rejected, signedOut)
  },
  selectors: {
    selectAuthStatus: (state) => state.status,
    selectCurrentUser: (state) => state.user,
    selectTwoFactorPending: (state) => state.challengeId !== null,
  },
})

declare module '@/store' {
  export interface LazyLoadedSlices extends WithSlice<typeof authSlice> {}
}

const injected = authSlice.injectInto(rootReducer)

export const { selectAuthStatus, selectCurrentUser, selectTwoFactorPending } = injected.selectors
export const { sessionExpired, userSignedIn, twoFactorCancelled, twoFactorRequested } =
  authSlice.actions
