import type { ReactNode } from 'react'

import { Container, type SxProps, type Theme } from '@/components/ui'

export type PageContainerProps = {
  children: ReactNode
  /** Narrow pages (forms, legal text) read better at `sm`/`md`. */
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl'
  sx?: SxProps<Theme>
}

/** Standard page width and vertical rhythm. Every page renders inside one. */
export function PageContainer({ children, maxWidth = 'lg', sx }: PageContainerProps) {
  return (
    <Container
      maxWidth={maxWidth}
      sx={[{ py: { xs: 3, md: 5 } }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {children}
    </Container>
  )
}
