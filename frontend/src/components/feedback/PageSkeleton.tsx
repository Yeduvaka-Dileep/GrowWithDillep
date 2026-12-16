import { AppSkeleton, Box, Grid, Stack } from '@/components/ui'

export type PageSkeletonProps = {
  /** Shape of the content being loaded. */
  variant?: 'grid' | 'detail' | 'list'
  /** Number of cards/rows for grid and list. */
  count?: number
}

/** Loading placeholder in the shape of the page, so the layout does not jump. */
export function PageSkeleton({ variant = 'grid', count = 6 }: PageSkeletonProps) {
  const items = Array.from({ length: count }, (_, index) => index)
  return (
    <Box aria-busy="true" aria-label="Loading" role="status" sx={{ py: 2 }}>
      <AppSkeleton variant="text" sx={{ fontSize: '2rem', width: { xs: '70%', md: '40%' } }} />
      <AppSkeleton variant="text" sx={{ width: { xs: '90%', md: '60%' }, mb: 3 }} />

      {variant === 'grid' ? (
        <Grid container spacing={3}>
          {items.map((index) => (
            <Grid key={index} size={{ xs: 12, sm: 6, lg: 4 }}>
              <AppSkeleton variant="rounded" sx={{ aspectRatio: '16 / 9', height: 'auto' }} />
              <AppSkeleton variant="text" sx={{ mt: 1 }} />
              <AppSkeleton variant="text" width="60%" />
            </Grid>
          ))}
        </Grid>
      ) : null}

      {variant === 'list' ? (
        <Stack spacing={2}>
          {items.map((index) => (
            <AppSkeleton key={index} variant="rounded" height={88} />
          ))}
        </Stack>
      ) : null}

      {variant === 'detail' ? (
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 8 }}>
            <AppSkeleton variant="rounded" sx={{ aspectRatio: '16 / 9', height: 'auto' }} />
            <AppSkeleton variant="text" sx={{ mt: 2 }} />
            <AppSkeleton variant="text" />
            <AppSkeleton variant="text" width="80%" />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <AppSkeleton variant="rounded" height={280} />
          </Grid>
        </Grid>
      ) : null}
    </Box>
  )
}
