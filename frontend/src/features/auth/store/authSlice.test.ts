import { describe, expect, it } from 'vitest'

import { makeStore } from '@/store'

import { getAccessToken, setAccessToken } from '@/api/http'
import {
  changePassword,
  login,
  logout,
  register,
  restoreSession,
  selectAuthStatus,
  selectCurrentUser,
  updateProfile,
} from './authSlice'
import { withTestApi } from '@/test/api'

const INVALID_CREDENTIALS = 'Incorrect email or password.'

withTestApi({ each: true })

describe('authSlice', () => {
  it('starts unknown and becomes anonymous when there is no session', async () => {
    const store = makeStore()
    expect(selectAuthStatus(store.getState())).toBe('unknown')
    await store.dispatch(restoreSession())
    expect(selectAuthStatus(store.getState())).toBe('anonymous')
  })

  it('logs in with valid credentials and keeps the token in memory', async () => {
    const store = makeStore()
    const result = await store.dispatch(login({ email: 'Student@demo.in ', password: 'Demo@1234' }))
    expect(login.fulfilled.match(result)).toBe(true)
    expect(selectCurrentUser(store.getState())?.name).toBe('Priya Sharma')
    // A signed JWT, kept only in memory: nothing about the session is written to storage.
    const token = getAccessToken() ?? ''
    expect(token.split('.')).toHaveLength(3)
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(token)
  })

  it('gives the same error for a wrong password and an unknown email', async () => {
    const store = makeStore()
    const wrongPassword = await store.dispatch(
      login({ email: 'student@demo.in', password: 'nope' }),
    )
    const unknownEmail = await store.dispatch(
      login({ email: 'who@demo.in', password: 'Demo@1234' }),
    )
    expect(wrongPassword.payload).toBe(INVALID_CREDENTIALS)
    expect(unknownEmail.payload).toBe(INVALID_CREDENTIALS)
    expect(selectAuthStatus(store.getState())).toBe('unknown')
  })

  it('keeps the session for a new store in the same tab and clears it on logout', async () => {
    await makeStore().dispatch(login({ email: 'member@demo.in', password: 'Demo@1234' }))
    const again = makeStore()
    await again.dispatch(restoreSession())
    expect(selectCurrentUser(again.getState())?.email).toBe('member@demo.in')
    await again.dispatch(logout())
    expect(selectAuthStatus(again.getState())).toBe('anonymous')
    expect(selectCurrentUser(again.getState())).toBeNull()
    expect(getAccessToken()).toBeNull()
  })

  it('is signed out when the token is gone and there is no refresh cookie', async () => {
    await makeStore().dispatch(login({ email: 'member@demo.in', password: 'Demo@1234' }))
    setAccessToken(null)
    const reloaded = makeStore()
    await reloaded.dispatch(restoreSession())
    expect(selectAuthStatus(reloaded.getState())).toBe('anonymous')
  })

  it('rejects registering an email that already exists', async () => {
    const store = makeStore()
    const result = await store.dispatch(
      register({
        name: 'Copy',
        email: 'ADMIN@demo.in',
        phone: '9845012345',
        password: 'Secret@123',
      }),
    )
    expect(register.rejected.match(result)).toBe(true)
  })

  it('registers with a normalised mobile number and an unfinished goals step', async () => {
    const store = makeStore()
    await store.dispatch(
      register({
        name: 'New Learner',
        email: 'new.learner@example.in',
        phone: '+91 87654-32109',
        password: 'Secret@123',
      }),
    )
    const user = selectCurrentUser(store.getState())
    expect(user?.phone).toBe('+91 87654 32109')
    expect(user?.profile.onboardedAt).toBeNull()
  })

  it('rejects a mobile number that is not an Indian mobile', async () => {
    const store = makeStore()
    const result = await store.dispatch(
      register({ name: 'Bad', email: 'bad@example.in', phone: '12345', password: 'Secret@123' }),
    )
    expect(result.payload).toBe('Enter a valid 10-digit mobile number.')
  })

  it('updates the profile, and needs the current password to change the email', async () => {
    const store = makeStore()
    await store.dispatch(login({ email: 'member@demo.in', password: 'Demo@1234' }))
    await store.dispatch(
      updateProfile({ name: 'Rahul V', profile: { interests: ['cat_govt'], city: 'Pune' } }),
    )
    expect(selectCurrentUser(store.getState())).toMatchObject({
      name: 'Rahul V',
      profile: { interests: ['cat_govt'], city: 'Pune' },
    })
    const wrong = await store.dispatch(
      updateProfile({ email: 'rahul@example.in', currentPassword: 'nope' }),
    )
    expect(wrong.payload).toBe('Your current password is not correct.')
    const taken = await store.dispatch(
      updateProfile({ email: 'student@demo.in', currentPassword: 'Demo@1234' }),
    )
    expect(taken.payload).toBe('This email is used by another account.')
  })

  it('changes the password; the new one works at the next login', async () => {
    const store = makeStore()
    await store.dispatch(login({ email: 'member@demo.in', password: 'Demo@1234' }))
    const wrong = await store.dispatch(
      changePassword({ currentPassword: 'x', newPassword: 'Newpass@123' }),
    )
    expect(wrong.payload).toBe('Your current password is not correct.')
    await store.dispatch(
      changePassword({ currentPassword: 'Demo@1234', newPassword: 'Newpass@123' }),
    )
    await store.dispatch(logout())
    const old = await store.dispatch(login({ email: 'member@demo.in', password: 'Demo@1234' }))
    expect(login.rejected.match(old)).toBe(true)
    const fresh = await store.dispatch(login({ email: 'member@demo.in', password: 'Newpass@123' }))
    expect(login.fulfilled.match(fresh)).toBe(true)
  })
})
