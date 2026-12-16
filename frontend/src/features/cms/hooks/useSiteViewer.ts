import { useMemo } from 'react'

import { useAuth, useInterests } from '@/features/auth'
import { isEntitlementActive, useMyEntitlements } from '@/features/library'
import { useNow } from '@/hooks'

import type { SiteViewer } from '../types'

/** The viewer as homepage personalisation sees it: visitor or member, customer, goals. */
export function useSiteViewer(): SiteViewer {
  const { user } = useAuth()
  const { interests } = useInterests()
  const entitlements = useMyEntitlements().data
  const now = useNow()
  return useMemo(
    () => ({
      isGuest: !user,
      isCustomer: (entitlements ?? []).some((e) => isEntitlementActive(e, now)),
      interests,
    }),
    [user, entitlements, interests, now],
  )
}
