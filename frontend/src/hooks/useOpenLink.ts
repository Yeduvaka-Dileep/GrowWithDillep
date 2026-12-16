import { useCallback } from 'react'
import { useNavigate } from 'react-router'

import { isExternalUrl, openInNewTab } from '@/lib/links'

/**
 * Follows an admin-written link from a click handler: app paths navigate in place, full web
 * addresses open in a new tab (the same rule as `AppLink` and `AppButton`).
 */
export function useOpenLink() {
  const navigate = useNavigate()
  return useCallback(
    (to: string) => {
      if (isExternalUrl(to)) openInNewTab(to)
      else void navigate(to)
    },
    [navigate],
  )
}
