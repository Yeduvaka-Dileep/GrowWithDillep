import type { ReactNode } from 'react'

import { PageContainer } from '@/components/layout'
import { AppCard, AppHeading, AppText, CardContent, Stack } from '@/components/ui'

export type AuthCardProps = {
  title: string
  subtitle?: ReactNode
  children: ReactNode
  footer?: ReactNode
}

/** Centred card used by the login and register pages. */
export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <PageContainer maxWidth="sm">
      <AppCard sx={{ maxWidth: 480, mx: 'auto' }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={1} sx={{ mb: 3 }}>
            <AppHeading level={1} look="h4">
              {title}
            </AppHeading>
            {subtitle ? <AppText color="text.secondary">{subtitle}</AppText> : null}
          </Stack>
          {children}
          {footer ? (
            <AppText variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
              {footer}
            </AppText>
          ) : null}
        </CardContent>
      </AppCard>
    </PageContainer>
  )
}
