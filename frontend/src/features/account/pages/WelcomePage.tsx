import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router'

import { PageContainer } from '@/components/layout'
import { AppButton, AppCard, AppHeading, AppText, CardContent, Stack } from '@/components/ui'
import { useAuth, useInterests } from '@/features/auth'
import { useDocumentTitle } from '@/hooks'
import { safeRedirectPath } from '@/lib/safeRedirect'

import { GoalsFields } from '../components/GoalsFields'
import { useProfileMutations } from '../hooks/useProfileMutations'
import { goalsSchema, type GoalsFormValues } from '../schemas'
import { goalsFromProfile, profileFromGoals } from '../utils'

/**
 * Step 2 of sign-up: goals. Pre-filled with what the visitor picked on the homepage. The answers
 * personalise the homepage, the course list and alerts. "Skip" is allowed (asked again later).
 */
export function WelcomePage() {
  useDocumentTitle('Your goals')
  const { user } = useAuth()
  const { guestInterests } = useInterests()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeRedirectPath(params.get('next'), '/account')
  const { update } = useProfileMutations()

  const { control, handleSubmit, formState } = useForm<GoalsFormValues>({
    resolver: zodResolver(goalsSchema),
    defaultValues: user ? goalsFromProfile(user.profile, guestInterests) : undefined,
  })

  const finish = async (patch: Parameters<typeof profileFromGoals>[0] | null) => {
    const ok = await update.mutateAsync({
      update: {
        profile: {
          ...(patch ? profileFromGoals(patch) : null),
          onboardedAt: new Date().toISOString(),
        },
      },
      success: patch ? 'Thanks! Your home page now shows what matters to you.' : undefined,
    })
    if (ok) navigate(next, { replace: true })
  }

  return (
    <PageContainer maxWidth="sm">
      <AppCard>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack spacing={1} sx={{ mb: 3 }}>
            <AppText variant="overline" color="primary">
              Step 2 of 2
            </AppText>
            <AppHeading level={1} look="h4">
              Welcome{user ? `, ${user.name.split(' ')[0]}` : ''}! Tell us your goal
            </AppHeading>
            <AppText color="text.secondary">
              It takes 20 seconds and makes the site show your exams and courses first.
            </AppText>
          </Stack>
          <Stack component="form" noValidate spacing={3} onSubmit={handleSubmit(finish)}>
            <GoalsFields control={control} />
            <Stack
              direction={{ xs: 'column-reverse', sm: 'row' }}
              spacing={1.5}
              sx={{ justifyContent: 'flex-end' }}
            >
              <AppButton onClick={() => void finish(null)} disabled={formState.isSubmitting}>
                Skip for now
              </AppButton>
              <AppButton
                type="submit"
                variant="contained"
                size="large"
                loading={formState.isSubmitting}
              >
                Save and continue
              </AppButton>
            </Stack>
          </Stack>
        </CardContent>
      </AppCard>
    </PageContainer>
  )
}
