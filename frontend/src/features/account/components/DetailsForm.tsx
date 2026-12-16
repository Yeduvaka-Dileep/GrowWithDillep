import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'

import { AppAlert, AppButton, AppCard, AppText, CardContent, Grid, Stack } from '@/components/ui'
import { FormPasswordField, FormTextField } from '@/components/ui/form'
import type { User } from '@/features/auth'

import { useProfileMutations } from '../hooks/useProfileMutations'
import { detailsSchema, type DetailsFormValues } from '../schemas'
import { AvatarField } from './AvatarField'

/** Photo, name, email and mobile — everything given at sign-up, editable. */
export function DetailsForm({ user }: { user: User }) {
  const { update, avatar } = useProfileMutations()
  const defaults: DetailsFormValues = {
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
    currentPassword: '',
  }
  const { control, handleSubmit, formState, reset, setError } = useForm<DetailsFormValues>({
    resolver: zodResolver(detailsSchema),
    values: defaults,
  })
  const email = useWatch({ control, name: 'email' })
  const emailChanged = email.trim().toLowerCase() !== user.email

  const onSubmit = handleSubmit(async (values) => {
    if (emailChanged && !values.currentPassword) {
      setError('currentPassword', { message: 'Enter your current password to change the email' })
      return
    }
    const ok = await update.mutateAsync({
      update: {
        name: values.name,
        phone: values.phone,
        ...(emailChanged ? { email: values.email, currentPassword: values.currentPassword } : null),
      },
      success: 'Your details are saved.',
    })
    if (ok) reset({ ...values, currentPassword: '' })
  })

  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        <Stack spacing={3}>
          <div>
            <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
              Personal details
            </AppText>
            <AppText variant="body2" color="text.secondary">
              The details you gave at sign-up. Your name appears on receipts and certificates.
            </AppText>
          </div>
          <AvatarField
            name={user.name}
            url={user.profile.avatarUrl}
            busy={update.isPending || avatar.isPending}
            onChange={(file) =>
              void (file
                ? avatar.mutateAsync(file)
                : update.mutateAsync({
                    update: { profile: { avatarUrl: null } },
                    success: 'Photo removed.',
                  }))
            }
          />
          <Stack component="form" noValidate spacing={2} onSubmit={onSubmit}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormTextField
                  control={control}
                  name="name"
                  label="Full name"
                  autoComplete="name"
                  fullWidth
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormTextField
                  control={control}
                  name="phone"
                  label="Mobile number"
                  type="tel"
                  autoComplete="tel-national"
                  fullWidth
                  required
                />
              </Grid>
              <Grid size={12}>
                <FormTextField
                  control={control}
                  name="email"
                  label="Email"
                  type="email"
                  autoComplete="email"
                  fullWidth
                  required
                />
              </Grid>
              {emailChanged ? (
                <Grid size={12}>
                  <AppAlert severity="info" sx={{ mb: 2 }}>
                    To change your email, confirm it is you. We will send a link to the new address.
                  </AppAlert>
                  <FormPasswordField
                    control={control}
                    name="currentPassword"
                    label="Current password"
                    autoComplete="current-password"
                    fullWidth
                  />
                </Grid>
              ) : null}
            </Grid>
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
                Save details
              </AppButton>
            </Stack>
          </Stack>
        </Stack>
      </CardContent>
    </AppCard>
  )
}
