import { useSearchParams } from 'react-router'

import { PageHeader } from '@/components/layout'
import { AppTabs, Box, Stack } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDocumentTitle } from '@/hooks'

import { DetailsForm } from '../components/DetailsForm'
import { DevicesCard } from '../components/DevicesCard'
import { GoalsForm } from '../components/GoalsForm'
import { PasswordForm } from '../components/PasswordForm'

type Tab = 'details' | 'goals' | 'security'

const TABS: readonly { value: Tab; label: string }[] = [
  { value: 'details', label: 'Personal details' },
  { value: 'goals', label: 'Goals' },
  { value: 'security', label: 'Password & devices' },
]

/** `/account/profile?tab=`: everything the learner gave at sign-up, editable. */
export function ProfilePage() {
  useDocumentTitle('Profile')
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((t) => t.value === params.get('tab'))?.value ?? 'details'
  if (!user) return null

  return (
    <>
      <PageHeader title="Profile" subtitle="Your details, goals and account security." />
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <AppTabs<Tab>
          aria-label="Profile section"
          value={tab}
          onChange={(value) =>
            setParams(value === 'details' ? {} : { tab: value }, { replace: true })
          }
          tabs={TABS}
        />
      </Box>
      {tab === 'details' ? <DetailsForm user={user} /> : null}
      {tab === 'goals' ? <GoalsForm user={user} /> : null}
      {tab === 'security' ? (
        <Stack spacing={3}>
          <PasswordForm />
          <DevicesCard />
        </Stack>
      ) : null}
    </>
  )
}
