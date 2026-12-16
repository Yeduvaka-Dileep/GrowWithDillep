import { useState } from 'react'

import { api } from '@/api/http'
import { AppAlert, AppButton, AppLink, AppTextField, Stack } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { toErrorMessage } from '@/lib/errors'

import { AuthCard } from '../components/AuthCard'

/** `/forgot-password`: emails a one-use reset link. The answer never reveals whether the email exists. */
export function ForgotPasswordPage() {
  useDocumentTitle('Forgot password')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email.')
    setBusy(true)
    setError(null)
    try {
      const answer = await api.post<{ message: string }>('/auth/forgot-password', {
        email: email.trim(),
      })
      setMessage(answer.message)
    } catch (err) {
      setError(toErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="We will email you a link to choose a new one."
      footer={<AppLink to="/login">Back to log in</AppLink>}
    >
      {message ? (
        <AppAlert severity="success">
          {message} It works once, for 1 hour. Check the spam folder too.
        </AppAlert>
      ) : (
        <Stack component="form" spacing={2.5} noValidate onSubmit={submit}>
          {error ? (
            <AppAlert severity="error" role="alert">
              {error}
            </AppAlert>
          ) : null}
          <AppTextField
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <AppButton type="submit" variant="contained" size="large" loading={busy}>
            Send reset link
          </AppButton>
        </Stack>
      )}
    </AuthCard>
  )
}
