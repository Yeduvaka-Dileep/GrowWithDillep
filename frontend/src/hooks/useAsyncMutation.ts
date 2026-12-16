import { useCallback, useEffect, useRef, useState } from 'react'

/** The part of TanStack Query's `UseMutationResult` that pages use. */
export type MutationResult<TVars, TData> = {
  mutateAsync: (vars: TVars) => Promise<TData>
  isPending: boolean
}

/**
 * Gives an async action (usually `dispatch(thunk(vars)).unwrap()`, which calls the API and reloads
 * the server data) the `useMutation` shape: `mutateAsync` and `isPending`.
 */
export function useAsyncMutation<TVars, TData>(
  mutationFn: (vars: TVars) => Promise<TData>,
): MutationResult<TVars, TData> {
  const [pendingCount, setPendingCount] = useState(0)
  const fnRef = useRef(mutationFn)
  useEffect(() => {
    fnRef.current = mutationFn
  })
  const mutateAsync = useCallback(async (vars: TVars) => {
    setPendingCount((n) => n + 1)
    try {
      return await fnRef.current(vars)
    } finally {
      setPendingCount((n) => n - 1)
    }
  }, [])
  return { mutateAsync, isPending: pendingCount > 0 }
}
