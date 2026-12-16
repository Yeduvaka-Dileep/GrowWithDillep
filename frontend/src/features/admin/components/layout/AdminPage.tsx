import type { ReactNode } from 'react'

import { Box } from '@/components/ui'

export type AdminPageProps = {
  /** `narrow` for forms and settings that read badly when stretched. */
  width?: 'full' | 'narrow'
  children: ReactNode
}

/**
 * Frame of every admin page: uses the whole width next to the sidebar (up to `xl`) with smaller
 * padding than the public site. Starts with an `AdminPageHeader`.
 */
export function AdminPage({ width = 'full', children }: AdminPageProps) {
  return (
    <Box
      sx={(t) => ({
        px: { xs: 2, sm: 3, xl: 4 },
        py: { xs: 2, md: 3 },
        mx: 'auto',
        width: '100%',
        maxWidth: width === 'narrow' ? t.breakpoints.values.lg : t.breakpoints.values.xl,
      })}
    >
      {children}
    </Box>
  )
}
