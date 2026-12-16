import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined'
import type { ReactNode } from 'react'

import { AppHeading, AppText, Stack } from '@/components/ui'

export type EmptyStateProps = {
  title: string
  description?: ReactNode
  icon?: ReactNode
  /** Usually a button that gets the user out of the empty state ("Browse courses"). */
  action?: ReactNode
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <Stack
      spacing={1.5}
      sx={{ alignItems: 'center', textAlign: 'center', py: { xs: 6, md: 10 }, px: 2 }}
    >
      <Stack sx={{ color: 'text.secondary', fontSize: 48 }} aria-hidden>
        {icon ?? <InboxOutlinedIcon fontSize="inherit" />}
      </Stack>
      <AppHeading level={2} look="h5">
        {title}
      </AppHeading>
      {description ? (
        <AppText color="text.secondary" sx={{ maxWidth: 480 }}>
          {description}
        </AppText>
      ) : null}
      {action ? <Stack sx={{ pt: 1 }}>{action}</Stack> : null}
    </Stack>
  )
}
