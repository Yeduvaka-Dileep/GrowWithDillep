import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import { useMemo, useState } from 'react'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { AppSearchField, AppText } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import { ROLE_LABEL } from '@/features/auth'
import { useDebounce, useDocumentTitle } from '@/hooks'
import { APP_LOCALE, APP_TIME_ZONE } from '@/lib/format'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { activitySheet } from '../exports'
import { useAuditLog } from '../hooks/useAdminData'
import type { AuditEntry } from '../types'

const timeFormatter = new Intl.DateTimeFormat(APP_LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: APP_TIME_ZONE,
})

const columns: AppDataColumn<AuditEntry>[] = [
  {
    id: 'summary',
    header: 'What happened',
    primary: true,
    render: (e) => <AppText variant="body2">{e.summary}</AppText>,
  },
  {
    id: 'who',
    header: 'By',
    render: (e) => `${e.actorName}${e.actorRole ? ` (${ROLE_LABEL[e.actorRole]})` : ''}`,
  },
  { id: 'when', header: 'When', render: (e) => timeFormatter.format(new Date(e.at)) },
]

/** Every admin action, newest first: who gave access, who changed prices, who restricted whom. */
export function ActivityPage() {
  useDocumentTitle('Activity log')
  const query = useAuditLog()
  const [q, setQ] = useState('')
  const debounced = useDebounce(q, 300)
  const rows = useMemo(() => {
    const term = debounced.trim().toLowerCase()
    return (query.data ?? []).filter(
      (e) => !term || `${e.summary} ${e.actorName}`.toLowerCase().includes(term),
    )
  }, [query.data, debounced])

  return (
    <AdminPage>
      <AdminPageHeader
        title="Activity log"
        subtitle="Every change made in the admin panel, by the admin and co-admins."
        actions={<ExportExcelButton name="activity" sheets={() => [activitySheet(rows)]} />}
      />
      <AppSearchField
        value={q}
        onChange={setQ}
        label="Search activity"
        sx={{ maxWidth: { sm: 420 }, mb: 3 }}
      />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="list" />}
        isEmpty={() => rows.length === 0}
        empty={
          <EmptyState
            icon={<HistoryOutlinedIcon fontSize="inherit" />}
            title="Nothing to show"
            description="Admin actions appear here as they happen."
          />
        }
      >
        {() => (
          <AppDataTable label="Activity" rows={rows} columns={columns} getRowId={(e) => e.id} />
        )}
      </QueryView>
    </AdminPage>
  )
}
