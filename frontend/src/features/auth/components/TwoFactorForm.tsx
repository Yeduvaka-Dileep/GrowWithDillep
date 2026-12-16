import { useState } from 'react'

import { AppAlert, AppButton, AppTextField, Stack } from '@/components/ui'
import { useAppDispatch } from '@/store'

import { twoFactorCancelled, verifyTwoFactor } from '../store/authSlice'

type Props = { onSignedIn: (name: string) => void }

/** Second step of a staff login: the code from the authenticator app, or a recovery code. */
export function TwoFactorForm({ onSignedIn }: Props) {
  const dispatch = useAppDispatch()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!code.trim()) return setError('Enter the code from your authenticator app.')
    setBusy(true)
    setError(null)
    const result = await dispatch(verifyTwoFactor(code.trim()))
    setBusy(false)
    if (verifyTwoFactor.fulfilled.match(result)) onSignedIn(result.payload.name)
    else setError(result.payload ?? 'That code did not work.')
  }

  return (
    <Stack component="form" spacing={2.5} noValidate onSubmit={submit}>
      <AppAlert severity="info">
        Two-step verification is on for this account. Enter the 6-digit code from your authenticator
        app, or one of your recovery codes.
      </AppAlert>
      {error ? (
        <AppAlert severity="error" role="alert">
          {error}
        </AppAlert>
      ) : null}
      <AppTextField
        label="Code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        autoComplete="one-time-code"
      />
      <AppButton type="submit" variant="contained" size="large" loading={busy}>
        Verify
      </AppButton>
      <AppButton variant="text" onClick={() => dispatch(twoFactorCancelled())}>
        Back
      </AppButton>
    </Stack>
  )
}
