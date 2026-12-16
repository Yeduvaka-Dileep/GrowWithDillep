import { describe, expect, it } from 'vitest'

import { api, ApiError } from '@/api/http'
import type { Coupon } from '@/features/checkout'
import { selectCoupons } from '@/features/checkout'
import { makeStore } from '@/store'
import { loadServerData, signIn, withTestApi } from '@/test/api'

import type { Referrals } from './hooks/useReferrals'

withTestApi()

const claim = (friendId: string) => api.post<Coupon>(`/me/referrals/${friendId}/claim`)

async function failure(promise: Promise<unknown>) {
  try {
    await promise
  } catch (error) {
    return error instanceof ApiError ? error.message : String(error)
  }
  return 'no error'
}

describe('refer a friend (/me/referrals)', () => {
  it('gives the learner a stable invite code and lists the friends who joined with it', async () => {
    const store = makeStore()
    await signIn(store, 'student')
    const first = await api.get<Referrals>('/me/referrals')
    const again = await api.get<Referrals>('/me/referrals')
    expect(first.code).toMatch(/^PRIYA[0-9A-Z]{4}$/)
    expect(again.code).toBe(first.code)
    expect(first.rewardPaise).toBe(10_000)
    // Arjun joined with Priya's link and has bought a course.
    expect(first.friends).toEqual([
      expect.objectContaining({ friendId: 'usr_1002', name: 'Arjun N.', status: 'bought' }),
    ])
  })

  it('lets the inviter claim the reward once, after the friend has bought', async () => {
    const store = makeStore()
    await signIn(store, 'student')
    const coupon = await claim('usr_1002')
    expect(coupon).toMatchObject({
      discountType: 'flat',
      value: 10_000,
      userIds: ['usr_student'],
      maxRedemptions: 1,
    })
    await loadServerData(store)
    expect(selectCoupons(store.getState()).some((c) => c.code === coupon.code)).toBe(true)
    const rows = await api.get<Referrals>('/me/referrals')
    expect(rows.friends[0]).toMatchObject({ status: 'claimed', couponCode: coupon.code })

    expect(await failure(claim('usr_1002'))).toBe('You already claimed this reward.')
    expect(await failure(claim('usr_1004'))).toBe('This friend did not join with your link.')
  })
})
