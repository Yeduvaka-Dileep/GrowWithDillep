import { useCallback } from 'react'

import type { QueryResult } from '@/lib/query'
import { useAppDispatch, useAppSelector } from '@/store'

import { refreshServerData, selectServerError, selectServerStatus } from './serverData'

/**
 * Wraps data read from the server-data slices (filled by `/bootstrap`) in the `QueryResult`
 * shape: pending until the first load, an error if it failed, `refetch` reloads.
 */
export function useServerQuery<T>(data: T | undefined): QueryResult<T> {
  const dispatch = useAppDispatch()
  const status = useAppSelector(selectServerStatus)
  const message = useAppSelector(selectServerError)
  const refetch = useCallback(() => dispatch(refreshServerData()), [dispatch])
  const ready = status === 'ready'
  return {
    data: ready ? data : undefined,
    isPending: status === 'idle' || status === 'loading',
    isError: status === 'error',
    error: status === 'error' ? new Error(message ?? 'Could not load the site.') : null,
    refetch,
  }
}
