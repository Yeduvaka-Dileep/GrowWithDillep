import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate, useSearchParams } from 'react-router'

import { AppAlert, AppButton, AppLink, Stack, notify } from '@/components/ui'
import { FormPasswordField, FormTextField } from '@/components/ui/form'
import { useDocumentTitle } from '@/hooks'
import { safeRedirectPath } from '@/lib/safeRedirect'
import { useAppDispatch, useAppSelector } from '@/store'

import { AuthCard } from '../components/AuthCard'
import { GoogleButton } from '../components/GoogleButton'
import { TwoFactorForm } from '../components/TwoFactorForm'
import { useAuth } from '../hooks/useAuth'
import { loginSchema, type LoginFormValues } from '../schemas'
import { login, selectTwoFactorPending, twoFactorRequested } from '../store/authSlice'

/** Messages for `/login?error=<code>` after a Google sign-in (backend docs/api/auth.md). */
const GOOGLE_ERRORS: Record<string, string> = {
  google_not_configured: 'Google sign-in is not set up yet. Use your email and password.',
  google_cancelled: 'Google sign-in was cancelled.',
  google_expired: 'Google sign-in took too long or was already used. Please try again.',
  google_failed: 'Google sign-in did not work. Please try again.',
  google_email_unverified: 'Your Google email is not verified. Use email and password.',
  link_requires_password:
    'You already have an account with this email. Log in with your password once and Google is connected for next time. No password yet? Use “Forgot your password?”.',
  restricted: 'This account is restricted. Contact support.',
}

export function LoginPage() {
  useDocumentTitle('Log in')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const next = safeRedirectPath(params.get('next'), '/')
  const { isAuthenticated } = useAuth()
  const twoFactor = useAppSelector(selectTwoFactorPending)
  // Staff with two-step codes come back from Google with a one-time challenge.
  const challenge = params.get('challenge')
  useEffect(() => {
    if (!challenge) return
    dispatch(twoFactorRequested(challenge))
    setParams(
      (current) => {
        current.delete('challenge')
        return current
      },
      { replace: true },
    )
  }, [challenge, dispatch, setParams])
  const googleError = params.get('error')
  const [serverError, setServerError] = useState<string | null>(
    googleError
      ? (GOOGLE_ERRORS[googleError] ?? 'Google sign-in did not work. Please try again.')
      : null,
  )

  const { control, handleSubmit, formState } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (isAuthenticated) return <Navigate to={next} replace />

  const welcomeBack = (name: string) => {
    notify.success(`Welcome back, ${name.split(' ')[0]}!`)
    navigate(next, { replace: true })
  }

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null)
    const result = await dispatch(login(values))
    if (login.fulfilled.match(result)) {
      if (result.payload.user) welcomeBack(result.payload.user.name)
    } else {
      setServerError(result.payload ?? 'Could not log in. Please try again.')
    }
  })

  const registerHref = `/register${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`

  return (
    <AuthCard
      title="Log in"
      subtitle="Access your courses and purchases."
      footer={
        <>
          New here? <AppLink to={registerHref}>Create an account</AppLink>
        </>
      }
    >
      {twoFactor ? (
        <TwoFactorForm onSignedIn={welcomeBack} />
      ) : (
        <>
          <GoogleButton next={next} />
          <Stack component="form" spacing={2.5} noValidate onSubmit={onSubmit}>
            {serverError ? (
              <AppAlert severity="error" role="alert">
                {serverError}
              </AppAlert>
            ) : null}
            <FormTextField
              control={control}
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
              required
            />
            <FormPasswordField
              control={control}
              name="password"
              label="Password"
              autoComplete="current-password"
              required
            />
            <AppButton
              type="submit"
              variant="contained"
              size="large"
              loading={formState.isSubmitting}
            >
              Log in
            </AppButton>
            <AppLink to="/forgot-password" variant="body2">
              Forgot your password?
            </AppLink>
          </Stack>
        </>
      )}
    </AuthCard>
  )
}
