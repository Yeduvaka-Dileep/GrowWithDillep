import { useEffect, useRef, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router'

import { AppAlert, AppCircularProgress, AppLink, Stack } from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { safeRedirectPath } from '@/lib/safeRedirect'
import { useAppDispatch } from '@/store'

import { AuthCard } from '../components/AuthCard'
import { completeExternalLogin } from '../store/authSlice'

/**
 * `/auth/complete?next=/x`: Google sign-in ends here. The server already set the refresh cookie;
 * this page turns it into a session and continues to `next` (new learners to the goals step).
 */
export function AuthCompletePage() {
  useDocumentTitle('Signing you in')
  const dispatch = useAppDispatch()
  const [params] = useSearchParams()
  const next = safeRedirectPath(params.get('next'), '/')
  const [state, setState] = useState<'working' | 'done' | 'failed'>('working')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    void dispatch(completeExternalLogin()).then((result) =>
      setState(completeExternalLogin.fulfilled.match(result) ? 'done' : 'failed'),
    )
  }, [dispatch])

  if (state === 'done') return <Navigate to={next} replace />

  return (
    <AuthCard title="Signing you in" subtitle="One moment…">
      {state === 'working' ? (
        <Stack sx={{ alignItems: 'center', py: 2 }}>
          <AppCircularProgress aria-label="Signing you in" />
        </Stack>
      ) : (
        <AppAlert severity="error" role="alert">
          Sign-in did not finish. <AppLink to="/login">Try again</AppLink>
        </AppAlert>
      )}
    </AuthCard>
  )
}
