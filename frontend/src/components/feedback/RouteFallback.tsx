import { AppCircularProgress, Stack } from '@/components/ui'

/** Shown while the first lazy route chunk loads. */
export function RouteFallback() {
  return (
    <Stack
      role="status"
      aria-label="Loading"
      sx={{ minHeight: '60vh', alignItems: 'center', justifyContent: 'center' }}
    >
      <AppCircularProgress />
    </Stack>
  )
}
