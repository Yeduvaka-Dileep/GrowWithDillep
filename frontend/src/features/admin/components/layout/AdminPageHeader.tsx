import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import type { ReactNode } from 'react'

import { AppHeading, AppLink, AppText, Stack } from '@/components/ui'

export type AdminPageHeaderProps = {
  title: string
  /** One line under the title. */
  subtitle?: ReactNode
  /** Link back to the parent list, shown above the title. */
  back?: { to: string; label: string }
  /** Buttons on the right; they wrap under the title on narrow screens. */
  actions?: ReactNode
}

/** Compact page header: back link, h1, subtitle and actions. One per page. */
export function AdminPageHeader({ title, subtitle, back, actions }: AdminPageHeaderProps) {
  return (
    <Stack
      direction="row"
      sx={{
        mb: { xs: 2, md: 3 },
        gap: 2,
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
      }}
    >
      <Stack spacing={0.25} sx={{ minWidth: 0, flex: '1 1 18rem' }}>
        {back ? (
          <AppLink
            to={back.to}
            variant="body2"
            color="text.secondary"
            underline="hover"
            sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}
          >
            <ArrowBackIcon fontSize="inherit" />
            {back.label}
          </AppLink>
        ) : null}
        <AppHeading level={1} look="h5" sx={{ fontWeight: 700 }}>
          {title}
        </AppHeading>
        {subtitle ? (
          <AppText component="div" variant="body2" color="text.secondary">
            {subtitle}
          </AppText>
        ) : null}
      </Stack>
      {actions ? (
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          {actions}
        </Stack>
      ) : null}
    </Stack>
  )
}
