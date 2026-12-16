import { notify } from '@/components/ui'
import { changePassword, updateProfile, uploadAvatar } from '@/features/auth'
import { useAsyncMutation } from '@/hooks'
import { toErrorMessage } from '@/lib/errors'
import { useAppDispatch } from '@/store'

type Update = Parameters<typeof updateProfile>[0]
type PasswordInput = Parameters<typeof changePassword>[0]

/**
 * Profile mutations in the `useMutation` shape. Each resolves to `true` on success and shows the
 * server's message on failure (so forms can stay open). Calls `PATCH /me` and
 * `POST /me/password`.
 */
export function useProfileMutations() {
  const dispatch = useAppDispatch()
  const run = async (action: () => Promise<unknown>, success?: string) => {
    try {
      await action()
      if (success) notify.success(success)
      return true
    } catch (error) {
      notify.error(toErrorMessage(error))
      return false
    }
  }
  const update = useAsyncMutation((input: { update: Update; success?: string }) =>
    run(() => dispatch(updateProfile(input.update)).unwrap(), input.success),
  )
  const password = useAsyncMutation((input: PasswordInput) =>
    run(() => dispatch(changePassword(input)).unwrap(), 'Password changed.'),
  )
  /** `POST /me/avatar`: the server checks and stores the photo. */
  const avatar = useAsyncMutation((file: File) =>
    run(() => dispatch(uploadAvatar(file)).unwrap(), 'Photo updated.'),
  )
  return { update, password, avatar }
}
