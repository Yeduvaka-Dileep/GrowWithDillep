/**
 * The result shape every data hook returns: a subset of TanStack Query's `UseQueryResult`, so a
 * hook can move to `useQuery(...)` without changing any page or component.
 */
export type QueryResult<T> = {
  data: T | undefined
  isPending: boolean
  isError: boolean
  error: Error | null
  refetch: () => unknown
}
