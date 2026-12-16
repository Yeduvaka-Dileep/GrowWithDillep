import type { ReactNode } from 'react'

import { AppHeading, AppText, Stack } from '@/components/ui'

export type PageHeaderProps = {
  title: string
  subtitle?: ReactNode
  /** Small label above the title (e.g. a category). */
  eyebrow?: ReactNode
  /** Buttons on the right (stack below the title on phones). */
  actions?: ReactNode
}

/** The page's h1 with optional subtitle and actions. One per page. */
export function PageHeader({ title, subtitle, eyebrow, actions }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ mb: { xs: 3, md: 4 }, alignItems: { sm: 'flex-end' }, justifyContent: 'space-between' }}
    >
      <Stack spacing={0.5} sx={{ minWidth: 0 }}>
        {eyebrow ? (
          <AppText variant="overline" color="primary">
            {eyebrow}
          </AppText>
        ) : null}
        <AppHeading level={1} look="h3">
          {title}
        </AppHeading>
        {subtitle ? <AppText color="text.secondary">{subtitle}</AppText> : null}
      </Stack>
      {actions ? (
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: 'wrap' }}>
          {actions}
        </Stack>
      ) : null}
    </Stack>
  )
}
