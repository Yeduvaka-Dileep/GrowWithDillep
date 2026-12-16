import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'

import { api } from '@/api/http'
import { AppAlert, AppCircularProgress, AppLink, Stack } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { toErrorMessage } from '@/lib/errors'

import { AuthCard } from '../components/AuthCard'

/** `/verify-email?token=…` from the sign-up email. */
export function VerifyEmailPage() {
  useDocumentTitle('Verify email')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    api
      .post('/auth/verify-email', { token })
      .then(() => setResult({ ok: true, message: 'Your email is verified. Thank you!' }))
      .catch((error: unknown) => setResult({ ok: false, message: toErrorMessage(error) }))
  }, [token])

  return (
    <AuthCard title="Verify your email" footer={<AppLink to="/">Go to the home page</AppLink>}>
      {result ? (
        <AppAlert severity={result.ok ? 'success' : 'error'}>{result.message}</AppAlert>
      ) : (
        <Stack sx={{ alignItems: 'center', py: 2 }}>
          <AppCircularProgress aria-label="Checking the link" />
        </Stack>
      )}
    </AuthCard>
  )
}
