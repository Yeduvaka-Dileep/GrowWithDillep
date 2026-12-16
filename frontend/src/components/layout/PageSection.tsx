import type { ReactNode } from 'react'

import { AppHeading, AppText, Box, Stack, type SxProps, type Theme } from '@/components/ui'

export type PageSectionProps = {
  title?: string
  subtitle?: ReactNode
  /** Link or button on the right of the title ("View all"). */
  action?: ReactNode
  children: ReactNode
  /** Accessible id, also usable as an anchor target. */
  id?: string
  sx?: SxProps<Theme>
}

/** A titled block within a page (h2). */
export function PageSection({ title, subtitle, action, children, id, sx }: PageSectionProps) {
  const headingId = id ? `${id}-title` : undefined
  return (
    <Box
      component="section"
      id={id}
      aria-labelledby={title ? headingId : undefined}
      sx={[{ py: { xs: 4, md: 6 } }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {title ? (
        <Stack
          direction="row"
          spacing={2}
          sx={{ mb: 3, alignItems: 'flex-end', justifyContent: 'space-between' }}
        >
          <Box>
            <AppHeading level={2} look="h4" id={headingId}>
              {title}
            </AppHeading>
            {subtitle ? (
              <AppText color="text.secondary" sx={{ mt: 0.5 }}>
                {subtitle}
              </AppText>
            ) : null}
          </Box>
          {action}
        </Stack>
      ) : null}
      {children}
    </Box>
  )
}
