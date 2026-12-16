import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import SendOutlinedIcon from '@mui/icons-material/SendOutlined'
import { useState } from 'react'

import {
  AppButton,
  AppCard,
  AppChoiceChips,
  AppIconButton,
  AppSelect,
  AppText,
  CardContent,
  Stack,
} from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import { useCategories } from '@/features/catalog'
import { selectAllBroadcasts, type Broadcast, type Segment } from '@/features/notifications'
import { useDocumentTitle, useNow } from '@/hooks'
import { formatDate } from '@/lib/format'
import { useAppSelector } from '@/store'

import { Text } from '../components/site/homepage/Text'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { segmentReach } from '../engagement'
import { useAccounts, useAllEntitlements } from '../hooks/useAdminData'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { deleteBroadcast, sendBroadcast } from '../store/commands/engagementCommands'

const WHO: readonly { value: Segment['who']; label: string }[] = [
  { value: 'everyone', label: 'All learners' },
  { value: 'customers', label: 'Learners with an active course' },
  { value: 'non_customers', label: 'Learners who have not bought' },
]

const EMPTY = {
  title: '',
  body: '',
  link: '',
  segment: { who: 'everyone', interests: [], userIds: [] } as Segment,
}

/** Send a message to learners' notification bells: everyone, buyers, non-buyers, or a goal. */
export function NotificationsAdminPage() {
  useDocumentTitle('Notifications')
  const now = useNow()
  const broadcasts = useAppSelector(selectAllBroadcasts)
  const categories = useCategories().data ?? []
  const accounts = useAccounts().data ?? []
  const entitlements = useAllEntitlements().data ?? []
  const [draft, setDraft] = useState(EMPTY)
  const send = useAdminCommand(sendBroadcast, (b) => `Sent “${b.title}”.`)
  const remove = useAdminCommand(deleteBroadcast, 'Message deleted.')
  const reach = segmentReach(draft.segment, accounts, entitlements, now)
  const setSegment = (patch: Partial<Segment>) =>
    setDraft((d) => ({ ...d, segment: { ...d.segment, ...patch } }))

  const audience = (s: Segment) =>
    s.userIds.length > 0
      ? `${s.userIds.length} named ${s.userIds.length === 1 ? 'learner' : 'learners'}`
      : [
          WHO.find((w) => w.value === s.who)?.label,
          ...s.interests.map((i) => categories.find((c) => c.id === i)?.name ?? i),
        ]
          .filter(Boolean)
          .join(' · ')

  const columns: AppDataColumn<Broadcast>[] = [
    {
      id: 'title',
      header: 'Message',
      primary: true,
      render: (b) => (
        <Stack sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">{b.title}</AppText>
          <AppText variant="caption" color="text.secondary">
            {b.body}
          </AppText>
        </Stack>
      ),
    },
    { id: 'to', header: 'To', render: (b) => audience(b.segment) },
    {
      id: 'sent',
      header: 'Sent',
      noWrap: true,
      render: (b) => `${formatDate(b.sentAt)} · ${b.sentBy}`,
    },
  ]

  return (
    <AdminPage>
      <AdminPageHeader
        title="Notifications"
        subtitle="Messages appear in learners' notification bell. Use them for new batches, free tests and offers."
      />
      <Stack spacing={3}>
        <AppCard>
          <CardContent>
            <Stack spacing={2}>
              <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
                New message
              </AppText>
              <Text
                label="Title"
                value={draft.title}
                onText={(title) => setDraft((d) => ({ ...d, title }))}
                max={80}
              />
              <Text
                label="Message"
                multiline
                value={draft.body}
                onText={(body) => setDraft((d) => ({ ...d, body }))}
                max={300}
              />
              <Text
                label="Link (optional)"
                placeholder="/courses/ssc-cgl-complete-2027"
                value={draft.link}
                onText={(link) => setDraft((d) => ({ ...d, link }))}
              />
              <AppSelect<Segment['who']>
                size="small"
                label="Send to"
                value={draft.segment.who}
                options={WHO}
                onChange={(who) => setSegment({ who })}
              />
              <div>
                <AppText variant="body2" sx={{ mb: 0.75 }}>
                  Only learners preparing for (none = any goal)
                </AppText>
                <AppChoiceChips
                  aria-label="Goals"
                  options={categories.map((c) => ({ value: c.id, label: c.name }))}
                  value={draft.segment.interests}
                  onChange={(interests) => setSegment({ interests })}
                />
              </div>
              <Stack
                direction="row"
                sx={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                  flexWrap: 'wrap',
                }}
              >
                <AppText color="text.secondary">
                  Reaches about <strong>{reach}</strong> {reach === 1 ? 'learner' : 'learners'}
                </AppText>
                <AppButton
                  variant="contained"
                  startIcon={<SendOutlinedIcon />}
                  loading={send.isPending}
                  disabled={reach === 0}
                  onClick={async () => {
                    const outcome = await send.mutateAsync({
                      ...draft,
                      link: draft.link.trim() || null,
                    })
                    if (outcome.ok) setDraft(EMPTY)
                  }}
                >
                  Send
                </AppButton>
              </Stack>
            </Stack>
          </CardContent>
        </AppCard>
        <AppDataTable
          label="Sent messages"
          rows={broadcasts}
          columns={columns}
          getRowId={(b) => b.id}
          actions={(b) => (
            <AppIconButton
              aria-label={`Delete ${b.title}`}
              color="error"
              onClick={() => void remove.mutateAsync({ id: b.id })}
            >
              <DeleteOutlinedIcon />
            </AppIconButton>
          )}
        />
      </Stack>
    </AdminPage>
  )
}
