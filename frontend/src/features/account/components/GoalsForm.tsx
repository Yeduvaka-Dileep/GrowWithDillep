import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { AppButton, AppCard, AppText, CardContent, Stack } from '@/components/ui'
import type { User } from '@/features/auth'

import { useProfileMutations } from '../hooks/useProfileMutations'
import { goalsSchema, type GoalsFormValues } from '../schemas'
import { goalsFromProfile, profileFromGoals } from '../utils'
import { GoalsFields } from './GoalsFields'

/** The goals chosen at sign-up, editable: they drive recommendations across the site. */
export function GoalsForm({ user }: { user: User }) {
  const { update } = useProfileMutations()
  const defaults = goalsFromProfile(user.profile)
  const { control, handleSubmit, formState, reset } = useForm<GoalsFormValues>({
    resolver: zodResolver(goalsSchema),
    values: defaults,
  })
  const onSubmit = handleSubmit(async (values) => {
    await update.mutateAsync({
      update: {
        profile: {
          ...profileFromGoals(values),
          onboardedAt: user.profile.onboardedAt ?? new Date().toISOString(),
        },
      },
      success: 'Goals saved. Recommendations are updated.',
    })
  })

  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
          Your goals
        </AppText>
        <AppText variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          The homepage, course list and alerts show these first.
        </AppText>
        <Stack component="form" noValidate spacing={3} onSubmit={onSubmit}>
          <GoalsFields control={control} />
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <AppButton
              onClick={() => reset(defaults)}
              disabled={!formState.isDirty || formState.isSubmitting}
            >
              Undo changes
            </AppButton>
            <AppButton
              type="submit"
              variant="contained"
              disabled={!formState.isDirty}
              loading={formState.isSubmitting}
            >
              Save goals
            </AppButton>
          </Stack>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
