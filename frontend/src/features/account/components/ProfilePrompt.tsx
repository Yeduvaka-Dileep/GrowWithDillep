import { AppAlert, AppButton, AppLinearProgress, AppText, Stack } from '@/components/ui'
import { needsOnboarding, type User } from '@/features/auth'

import { profileCompleteness } from '../utils'

/** Nudges: answer the goals step, or finish the profile. Nothing when the profile is complete. */
export function ProfilePrompt({ user }: { user: User }) {
  if (needsOnboarding(user)) {
    return (
      <AppAlert
        severity="info"
        title="Tell us your goal"
        action={
          <AppButton color="inherit" size="small" to="/welcome?next=/account">
            Choose
          </AppButton>
        }
      >
        Pick what you are preparing for and we will show those courses, offers and exam dates first.
      </AppAlert>
    )
  }
  const percent = profileCompleteness(user)
  if (percent >= 100) return null
  return (
    <AppAlert
      severity="info"
      icon={false}
      action={
        <AppButton color="inherit" size="small" to="/account/profile?tab=goals">
          Complete
        </AppButton>
      }
    >
      <Stack spacing={1} sx={{ minWidth: { sm: 280 } }}>
        <AppText variant="body2">
          Your profile is {percent}% complete — better details, better suggestions.
        </AppText>
        <AppLinearProgress
          variant="determinate"
          value={percent}
          aria-label="Profile completeness"
        />
      </Stack>
    </AppAlert>
  )
}
