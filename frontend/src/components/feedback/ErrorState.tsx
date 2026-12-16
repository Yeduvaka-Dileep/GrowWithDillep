import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined'
import RefreshIcon from '@mui/icons-material/Refresh'

import { AppButton, AppHeading, AppText, Stack } from '@/components/ui'

export type ErrorStateProps = {
  title?: string
  /** A friendly message. Never pass raw server errors or stack traces. */
  message?: string
  onRetry?: () => void
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this right now. Please try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <Stack
      role="alert"
      spacing={1.5}
      sx={{ alignItems: 'center', textAlign: 'center', py: { xs: 6, md: 10 }, px: 2 }}
    >
      <Stack sx={{ color: 'error.main', fontSize: 48 }} aria-hidden>
        <ErrorOutlineIcon fontSize="inherit" />
      </Stack>
      <AppHeading level={2} look="h5">
        {title}
      </AppHeading>
      <AppText color="text.secondary" sx={{ maxWidth: 480 }}>
        {message}
      </AppText>
      {onRetry ? (
        <AppButton variant="outlined" startIcon={<RefreshIcon />} onClick={onRetry}>
          Try again
        </AppButton>
      ) : null}
    </Stack>
  )
}
