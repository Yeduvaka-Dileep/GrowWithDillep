import { useState } from 'react'

import { AppButton, AppChoiceChips, notify, Stack } from '@/components/ui'
import { updateProfile, useAuth, useInterests, useRequireLogin } from '@/features/auth'
import { useCategories } from '@/features/catalog'
import { useAppDispatch } from '@/store'

import type { GoalPickerSection } from '../../types'
import { SectionShell } from './SectionShell'

/**
 * "What are you preparing for?" Members' choice goes to their profile and the homepage re-orders
 * itself (goal hero, offers, picked courses). Visitors may tick goals, but the button (like every
 * action button) asks them to log in first; their ticks are kept in this browser and pre-fill the
 * goals step after sign-up.
 */
export function GoalPickerBlock({ section }: { section: GoalPickerSection }) {
  const categories = useCategories().data ?? []
  const { user } = useAuth()
  const { chooseGuestInterests } = useInterests()
  const dispatch = useAppDispatch()
  const { requireLogin } = useRequireLogin()
  const [picked, setPicked] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!user) {
      chooseGuestInterests(picked)
      requireLogin()
      return
    }
    setSaving(true)
    try {
      await dispatch(updateProfile({ profile: { ...user.profile, interests: picked } })).unwrap()
      notify.success('Your homepage now shows your goals first.')
    } catch (error) {
      notify.error(typeof error === 'string' ? error : 'Could not save your goals. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <SectionShell id={section.id} title={section.heading} subtitle={section.subheading} tinted>
      <Stack spacing={3} sx={{ alignItems: 'flex-start' }}>
        <AppChoiceChips
          aria-label={section.heading}
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          value={picked}
          onChange={setPicked}
        />
        <AppButton
          variant="contained"
          disabled={picked.length === 0}
          loading={saving}
          onClick={() => void save()}
        >
          Show my courses
        </AppButton>
      </Stack>
    </SectionShell>
  )
}
