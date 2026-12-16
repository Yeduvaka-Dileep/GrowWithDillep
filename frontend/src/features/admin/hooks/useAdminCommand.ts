import type { AsyncThunkAction } from '@reduxjs/toolkit'

import { notify } from '@/components/ui'
import { useAsyncMutation } from '@/hooks'
import { toErrorMessage } from '@/lib/errors'
import { useAppDispatch, type AppDispatch, type RootState } from '@/store'

type ThunkConfig = { state: RootState; dispatch: AppDispatch; rejectValue: string }

export type CommandOutcome<T> = { ok: true; data: T } | { ok: false }

/**
 * Runs an admin command as a mutation: `{ mutateAsync, isPending }`. On success it shows
 * `successMessage` (if any); on failure the reason from the "server" as an error toast. The promise
 * never rejects: it resolves to `{ ok: false }` on failure, so callers just check `outcome.ok`.
 */
export function useAdminCommand<TArg, TResult>(
  command: (arg: TArg) => AsyncThunkAction<TResult, TArg, ThunkConfig>,
  successMessage?: string | ((result: TResult, arg: TArg) => string),
) {
  const dispatch = useAppDispatch()
  return useAsyncMutation(async (arg: TArg): Promise<CommandOutcome<TResult>> => {
    try {
      const result = await dispatch(command(arg)).unwrap()
      if (successMessage) {
        notify.success(
          typeof successMessage === 'function' ? successMessage(result, arg) : successMessage,
        )
      }
      return { ok: true, data: result }
    } catch (error) {
      notify.error(toErrorMessage(error))
      return { ok: false }
    }
  })
}
