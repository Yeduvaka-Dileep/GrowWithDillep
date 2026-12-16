import GoogleIcon from '@mui/icons-material/Google'

import { apiUrl } from '@/api/http'
import { AppButton, Divider } from '@/components/ui'

type Props = {
  /** Where to land after signing in (a safe in-app path). */
  next: string
  label?: string
}

/**
 * "Continue with Google". The server does the whole OpenID Connect + PKCE exchange
 * (`/auth/google/start`), sets the refresh cookie and sends the browser to `/auth/complete`.
 * The same button signs up a new learner or logs in an existing one (LOGIN.md).
 */
export function GoogleButton({ next, label = 'Continue with Google' }: Props) {
  return (
    <>
      <AppButton
        variant="outlined"
        size="large"
        fullWidth
        startIcon={<GoogleIcon />}
        href={apiUrl(`/auth/google/start?next=${encodeURIComponent(next)}`)}
      >
        {label}
      </AppButton>
      <Divider>or</Divider>
    </>
  )
}
