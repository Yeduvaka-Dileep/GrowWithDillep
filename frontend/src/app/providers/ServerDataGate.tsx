import type { ReactNode } from 'react'

import { refreshServerData, selectServerStatus } from '@/api/serverData'
import { ErrorState, RouteFallback } from '@/components/feedback'
import { useAppDispatch, useAppSelector } from '@/store'

import { LiveUpdates } from './LiveUpdates'

/**
 * Renders the app once the first `/bootstrap` has answered (the site settings, menu, catalogue
 * and the signed-in user's data all come from it). Until then a loader; if the server cannot be
 * reached, a message with "Try again".
 */
export function ServerDataGate({ children }: { children: ReactNode }) {
  const status = useAppSelector(selectServerStatus)
  const dispatch = useAppDispatch()
  if (status === 'ready') {
    return (
      <>
        <LiveUpdates />
        {children}
      </>
    )
  }
  if (status === 'error') {
    return (
      <ErrorState
        title="We could not reach the server"
        message="Check your internet connection and try again."
        onRetry={() => void dispatch(refreshServerData())}
      />
    )
  }
  return <RouteFallback />
}
