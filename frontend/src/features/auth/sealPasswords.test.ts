import { afterEach, describe, expect, it, vi } from 'vitest'

import { api } from '@/api/http'
import { ACCOUNTS, withTestApi } from '@/test/api'

import { withSealedPasswords } from './sealPasswords'

withTestApi()

afterEach(() => vi.unstubAllGlobals())

describe('withSealedPasswords', () => {
  it('replaces the password with a sealed part the server can open once', async () => {
    const body = await withSealedPasswords(ACCOUNTS.student)
    expect(body).toMatchObject({ email: ACCOUNTS.student.email })
    expect(body).not.toHaveProperty('password')
    expect(JSON.stringify(body)).not.toContain(ACCOUNTS.student.password)

    await expect(api.post('/auth/login', body)).resolves.toHaveProperty('accessToken')
    await expect(api.post('/auth/login', body)).rejects.toThrow(/open too long/)
  })

  it('seals differently every time', async () => {
    const first = await withSealedPasswords({ password: 'Same@1234' })
    const second = await withSealedPasswords({ password: 'Same@1234' })
    expect(first.sealed?.data).not.toBe(second.sealed?.data)
  })

  it('leaves requests without a password alone', async () => {
    await expect(withSealedPasswords({ name: 'Asha' } as object)).resolves.toEqual({ name: 'Asha' })
  })

  it('never falls back to sending the password as it is', async () => {
    vi.stubGlobal('crypto', {})
    await expect(withSealedPasswords(ACCOUNTS.student)).rejects.toThrow(/not secure/)
  })
})
