import { useState } from 'react'
import { useSearchParams } from 'react-router'

import { api } from '@/api/http'
import { AppAlert, AppButton, AppLink, AppPasswordField, Stack } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { toErrorMessage } from '@/lib/errors'

import { AuthCard } from '../components/AuthCard'
import { strongPassword } from '../schemas'
import { withSealedPasswords } from '../sealPasswords'
import { PASSWORD_RULES } from '../utils'

/** `/reset-password?token=…` from the email. Every session of the account is signed out. */
export function ResetPasswordPage() {
  useDocumentTitle('Choose a new password')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const check = strongPassword.safeParse(password)
    if (!check.success)
      return setError(check.error.issues[0]?.message ?? 'Choose a stronger password.')
    if (password !== confirm) return setError('The passwords do not match.')
    setBusy(true)
    setError(null)
    try {
      await api.post('/auth/reset-password', await withSealedPasswords({ token, password }))
      setDone(true)
    } catch (err) {
      setError(toErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard
      title="Choose a new password"
      subtitle={PASSWORD_RULES.map((rule) => rule.message).join(' · ')}
      footer={<AppLink to="/login">Back to log in</AppLink>}
    >
      {!token ? (
        <AppAlert severity="error">This link is incomplete. Ask for a new one.</AppAlert>
      ) : done ? (
        <AppAlert severity="success">
          Your password is changed. <AppLink to="/login">Log in</AppLink>
        </AppAlert>
      ) : (
        <Stack component="form" spacing={2.5} noValidate onSubmit={submit}>
          {error ? (
            <AppAlert severity="error" role="alert">
              {error}
            </AppAlert>
          ) : null}
          <AppPasswordField
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <AppPasswordField
            label="Repeat the new password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
          <AppButton type="submit" variant="contained" size="large" loading={busy}>
            Save password
          </AppButton>
        </Stack>
      )}
    </AuthCard>
  )
}
