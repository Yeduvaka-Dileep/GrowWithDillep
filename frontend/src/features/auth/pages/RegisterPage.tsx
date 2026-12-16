import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate, useSearchParams } from 'react-router'

import { AppAlert, AppButton, AppLink, Stack, notify } from '@/components/ui'
import { FormCheckbox, FormPasswordField, FormTextField } from '@/components/ui/form'
import { useDocumentTitle } from '@/hooks'
import { safeRedirectPath } from '@/lib/safeRedirect'
import { useAppDispatch } from '@/store'

import { AuthCard } from '../components/AuthCard'
import { GoogleButton } from '../components/GoogleButton'
import { useAuth } from '../hooks/useAuth'
import { registerSchema, type RegisterFormValues } from '../schemas'
import { register } from '../store/authSlice'
import { PASSWORD_RULES } from '../utils'

export function RegisterPage() {
  useDocumentTitle('Create account')
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeRedirectPath(params.get('next'), '/courses')
  const invite = params.get('ref')
  // New learners answer the goals step first, then continue to where they were going.
  const welcome = `/welcome?next=${encodeURIComponent(next)}`
  const { isAuthenticated } = useAuth()
  const [serverError, setServerError] = useState<string | null>(null)

  const { control, handleSubmit, formState } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  })

  if (isAuthenticated) return <Navigate to={next} replace />

  const onSubmit = handleSubmit(async ({ name, email, phone, password }) => {
    setServerError(null)
    const result = await dispatch(
      register({ name, email, phone, password, referralCode: invite ?? undefined }),
    )
    if (register.fulfilled.match(result)) {
      notify.success('Your account is ready.')
      navigate(welcome, { replace: true })
    } else {
      setServerError(result.payload ?? 'Could not create your account. Please try again.')
    }
  })

  return (
    <AuthCard
      title="Create your account"
      subtitle="Step 1 of 2 · Free to join. Pay only for the courses you want."
      footer={
        <>
          Already have an account? <AppLink to="/login">Log in</AppLink>
        </>
      }
    >
      <GoogleButton next={welcome} label="Sign up with Google" />
      <Stack component="form" spacing={2.5} noValidate onSubmit={onSubmit}>
        {invite ? (
          <AppAlert severity="success">
            A friend invited you. Join now: your welcome offers are shown at checkout.
          </AppAlert>
        ) : null}
        {serverError ? (
          <AppAlert severity="error" role="alert">
            {serverError}
          </AppAlert>
        ) : null}
        <FormTextField
          control={control}
          name="name"
          label="Full name"
          autoComplete="name"
          required
        />
        <FormTextField
          control={control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
        />
        <FormTextField
          control={control}
          name="phone"
          label="Mobile number"
          type="tel"
          autoComplete="tel-national"
          required
          helperText="For exam alerts and order updates. We never share it."
          slotProps={{ htmlInput: { inputMode: 'tel' } }}
        />
        <FormPasswordField
          control={control}
          name="password"
          label="Password"
          autoComplete="new-password"
          required
          helperText={PASSWORD_RULES.map((rule) => rule.message).join(' · ')}
        />
        <FormPasswordField
          control={control}
          name="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          required
        />
        <FormCheckbox
          control={control}
          name="acceptTerms"
          label={
            <>
              I agree to the <AppLink to="/legal/terms">Terms</AppLink> and{' '}
              <AppLink to="/legal/privacy">Privacy Policy</AppLink>
            </>
          }
        />
        <AppButton type="submit" variant="contained" size="large" loading={formState.isSubmitting}>
          Create account
        </AppButton>
      </Stack>
    </AuthCard>
  )
}
