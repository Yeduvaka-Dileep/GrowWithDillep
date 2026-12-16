import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/api/http'
import { refreshServerData } from '@/api/serverData'
import type { Coupon } from '@/features/checkout'
import { useAppDispatch } from '@/store'

export type ReferralStatus = 'joined' | 'bought' | 'claimed'

export type ReferralRow = {
  friendId: string
  /** First name and initial only (privacy). */
  name: string
  joinedAt: string
  status: ReferralStatus
  couponCode: string | null
}

/** `GET /me/referrals`: my invite code, the reward and the friends who joined with it. */
export type Referrals = {
  code: string
  rewardPaise: number
  rewardDays: number
  friends: ReferralRow[]
}

const referralsKey = ['me', 'referrals'] as const

export function useReferrals(enabled: boolean) {
  return useQuery({
    queryKey: referralsKey,
    queryFn: ({ signal }) => api.get<Referrals>('/me/referrals', signal),
    enabled,
  })
}

/**
 * Claims the reward for a friend's first purchase (`POST /me/referrals/:friendId/claim`): the
 * server checks it and creates a personal coupon, which then shows at checkout.
 */
export function useClaimReferral() {
  const client = useQueryClient()
  const dispatch = useAppDispatch()
  return useMutation({
    mutationFn: (friendId: string) =>
      api.post<Coupon>(`/me/referrals/${encodeURIComponent(friendId)}/claim`),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: referralsKey })
      void dispatch(refreshServerData())
    },
  })
}
