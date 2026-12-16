import { api } from '@/api/http'
import { refreshServerData } from '@/api/serverData'
import { hasPermission, selectCurrentUser, type Permission, type User } from '@/features/auth'
import { toErrorMessage } from '@/lib/errors'
import { createAppAsyncThunk, type AppDispatch, type RootState } from '@/store'

export type CommandContext = {
  actor: User
  getState: () => RootState
  dispatch: AppDispatch
  /** The API client; the server checks the permission again and writes the activity log. */
  api: typeof api
  now: number
}

/** Thrown inside a command to reject it with a message for the admin. */
export class CommandError extends Error {}

/**
 * One admin API call as a thunk: checks the signed-in staff member has (any of) the permission(s)
 * for quick feedback, runs the request, then reloads `/bootstrap` so every screen shows the
 * server's data. Rejects with the server's message (written for people); pages call `.unwrap()`.
 */
export function adminCommand<TArg, TResult>(
  type: string,
  permission: Permission | readonly Permission[],
  run: (arg: TArg, context: CommandContext) => TResult | Promise<TResult>,
) {
  const needed = typeof permission === 'string' ? [permission] : permission
  return createAppAsyncThunk<TResult, TArg>(
    `admin/${type}`,
    async (arg, { getState, dispatch, rejectWithValue }) => {
      const actor = selectCurrentUser(getState())
      if (!actor || !needed.some((p) => hasPermission(actor, p))) {
        return rejectWithValue('You do not have permission to do this.')
      }
      try {
        const result = await run(arg, { actor, getState, dispatch, api, now: Date.now() })
        await dispatch(refreshServerData())
        return result
      } catch (error) {
        return rejectWithValue(toErrorMessage(error))
      }
    },
  )
}
