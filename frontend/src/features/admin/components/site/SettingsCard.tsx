import type { ReactNode } from 'react'

import { AppAlert, AppButton, AppCard, AppText, CardContent, Divider, Stack } from '@/components/ui'

export type SettingsCardProps = {
  title: string
  description: string
  children: ReactNode
  dirty: boolean
  saving: boolean
  /** Another admin saved this part while it was being edited here. */
  changedElsewhere?: boolean
  onSave: () => void
  onReset: () => void
}

/** One block of site settings with its own Save / Undo changes. */
export function SettingsCard({
  title,
  description,
  children,
  dirty,
  saving,
  changedElsewhere = false,
  onSave,
  onReset,
}: SettingsCardProps) {
  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
          {title}
        </AppText>
        <AppText variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          {description}
        </AppText>
        {changedElsewhere ? (
          <AppAlert severity="warning" sx={{ mb: 2 }}>
            Someone else changed this since you started. Saving replaces their change; “Undo
            changes” shows it.
          </AppAlert>
        ) : null}
        {children}
      </CardContent>
      <Divider />
      <Stack
        direction="row"
        sx={{ gap: 1, justifyContent: 'flex-end', px: { xs: 2, md: 3 }, py: 1.5 }}
      >
        <AppButton onClick={onReset} disabled={!dirty || saving}>
          Undo changes
        </AppButton>
        <AppButton variant="contained" onClick={onSave} disabled={!dirty} loading={saving}>
          Save
        </AppButton>
      </Stack>
    </AppCard>
  )
}
