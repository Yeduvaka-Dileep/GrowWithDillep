import type { ReactNode } from 'react'

import type { QueryResult } from '@/lib/query'

import { ErrorState } from './ErrorState'
import { PageSkeleton } from './PageSkeleton'

export type QueryViewProps<T> = {
  query: QueryResult<T>
  /** Rendered on success. */
  children: (data: T) => ReactNode
  /** Loading placeholder; defaults to a grid skeleton. */
  loading?: ReactNode
  /** Returns true when the data counts as empty, so `empty` is shown instead. */
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
  /** Shown when the query succeeded with no data (e.g. an unknown slug). */
  notFound?: ReactNode
  errorMessage?: string
}

/**
 * Renders the four states every data screen needs (loading, error, empty, success) from a
 * TanStack-Query-shaped result. See FRONTEND_RULES.md §14.
 */
export function QueryView<T>({
  query,
  children,
  loading,
  isEmpty,
  empty,
  notFound,
  errorMessage,
}: QueryViewProps<T>) {
  if (query.isPending) return <>{loading ?? <PageSkeleton />}</>
  if (query.isError) return <ErrorState message={errorMessage} onRetry={() => query.refetch()} />
  if (query.data === undefined) return <>{notFound ?? null}</>
  if (isEmpty?.(query.data)) return <>{empty ?? null}</>
  return <>{children(query.data)}</>
}
