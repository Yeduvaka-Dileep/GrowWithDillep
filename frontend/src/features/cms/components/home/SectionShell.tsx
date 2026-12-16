import type { ReactNode } from 'react'

import { PageSection } from '@/components/layout'
import { Reveal } from '@/components/motion'
import { Box, Container } from '@/components/ui'

/** Standard homepage block frame: container, titled section and a scroll reveal. */
export function SectionShell({
  id,
  title,
  subtitle,
  action,
  tinted = false,
  children,
}: {
  id: string
  title: string
  subtitle?: string
  action?: ReactNode
  /** Light background band to separate blocks. */
  tinted?: boolean
  children: ReactNode
}) {
  return (
    <Box sx={tinted ? { bgcolor: 'action.hover' } : undefined}>
      <Container maxWidth="lg">
        <PageSection id={id} title={title} subtitle={subtitle || undefined} action={action}>
          <Reveal>{children}</Reveal>
        </PageSection>
      </Container>
    </Box>
  )
}
