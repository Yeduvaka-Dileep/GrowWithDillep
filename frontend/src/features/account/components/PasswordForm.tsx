import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { AppButton, AppCard, AppText, CardContent, Stack } from '@/components/ui'
import { FormPasswordField } from '@/components/ui/form'
import { PASSWORD_RULES } from '@/features/auth'

import { useProfileMutations } from '../hooks/useProfileMutations'
import { passwordSchema, type PasswordFormValues } from '../schemas'

const EMPTY: PasswordFormValues = { currentPassword: '', newPassword: '', confirmPassword: '' }

/** Change the password (current one required). */
export function PasswordForm() {
  const { password } = useProfileMutations()
  const { control, handleSubmit, formState, reset } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: EMPTY,
  })
  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    if (await password.mutateAsync({ currentPassword, newPassword })) reset(EMPTY)
  })
  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
          Change password
        </AppText>
        <Stack component="form" noValidate spacing={2} onSubmit={onSubmit} sx={{ maxWidth: 420 }}>
          <FormPasswordField
            control={control}
            name="currentPassword"
            label="Current password"
            autoComplete="current-password"
          />
          <FormPasswordField
            control={control}
            name="newPassword"
            label="New password"
            autoComplete="new-password"
            helperText={PASSWORD_RULES.map((rule) => rule.message).join(' · ')}
          />
          <FormPasswordField
            control={control}
            name="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
          />
          <AppButton
            type="submit"
            variant="contained"
            loading={formState.isSubmitting}
            sx={{ alignSelf: 'flex-start' }}
          >
            Change password
          </AppButton>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
