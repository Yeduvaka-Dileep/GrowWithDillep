import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined'
import MailOutlineIcon from '@mui/icons-material/EmailOutlined'
import MoreTimeIcon from '@mui/icons-material/MoreTime'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, AppIconButton, AppTabs, AppText, AppTooltip, Box, Grid } from '@/components/ui'
import { AppDataTable } from '@/components/ui/table'
import { useAuth } from '@/features/auth'
import { useDocumentTitle, useNow } from '@/hooks'
import { pluralize } from '@/lib/format'

import { BulkExtendDialog } from '../components/common/BulkExtendDialog'
import { BulkResultAlert } from '../components/common/BulkResultAlert'
import { SelectionBar } from '../components/common/SelectionBar'
import { StatCard } from '../components/common/StatCard'
import { AdminPage } from '../components/layout/AdminPage'
import { renewalColumns } from '../components/renewals/renewalColumns'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { accessSheet } from '../exports'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { useAccounts } from '../hooks/useAdminData'
import { useRenewalCounts, useRenewals, useRevenueReport } from '../hooks/useSalesData'
import { RENEWAL_WINDOW_LABEL, type RenewalWindow } from '../renewals'
import { bulkExtendAccess, sendRenewalReminders } from '../store/commands/renewalCommands'
import type { BulkResult } from '../types'

const WINDOWS: readonly RenewalWindow[] = ['7', '30', 'ended']

export function RenewalsPage() {
  useDocumentTitle('Renewals')
  const { can } = useAuth()
  const now = useNow()
  const [params, setParams] = useSearchParams()
  const window = WINDOWS.find((w) => w === params.get('window')) ?? '7'
  const query = useRenewals(window)
  const counts = useRenewalCounts()
  const renewals = useRevenueReport().data?.renewals
  const accounts = useAccounts().data
  const byId = useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a])), [accounts])
  const [selected, setSelected] = useState<string[]>([])
  const [extending, setExtending] = useState<string[] | null>(null)
  const [result, setResult] = useState<{ label: string; result: BulkResult } | null>(null)
  const remind = useAdminCommand(sendRenewalReminders)
  const extend = useAdminCommand(bulkExtendAccess)

  const rows = query.data ?? []
  const selection = selected.filter((id) => rows.some((r) => r.id === id))

  const sendReminders = async (ids: string[]) => {
    const outcome = await remind.mutateAsync({ entitlementIds: ids })
    if (outcome.ok) {
      setResult({ label: 'Renewal reminder emailed', result: outcome.data })
      setSelected([])
    }
  }

  return (
    <AdminPage>
      <AdminPageHeader
        title="Renewals"
        subtitle="People whose access is ending or just ended. Remind them to renew, or extend their access."
        actions={
          <ExportExcelButton name="renewals" sheets={() => [accessSheet('Renewals', rows, byId)]} />
        }
      />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Ending in 7 days" value={counts['7']} hint="Most urgent" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard label="Ending in 30 days" value={counts['30']} hint="Plan the reminders" />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label="Ended, not renewed"
            value={counts.ended}
            hint="Last 30 days — win them back"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatCard
            label="Renewal rate"
            value={renewals?.rate == null ? '—' : `${Math.round(renewals.rate * 100)}%`}
            hint={
              renewals
                ? `${renewals.renewed} of ${renewals.ended} paid plans ended in 90 days`
                : undefined
            }
          />
        </Grid>
      </Grid>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <AppTabs<RenewalWindow>
          aria-label="Renewal window"
          value={window}
          onChange={(value) => {
            setSelected([])
            setParams(value === '7' ? {} : { window: value }, { replace: true })
          }}
          tabs={WINDOWS.map((w) => ({
            value: w,
            label: `${RENEWAL_WINDOW_LABEL[w]} (${counts[w]})`,
          }))}
        />
      </Box>
      {result ? (
        <BulkResultAlert
          result={result.result}
          doneLabel={result.label}
          onClose={() => setResult(null)}
        />
      ) : null}
      <SelectionBar
        count={selection.length}
        noun={['person', 'people']}
        onClear={() => setSelected([])}
      >
        <AppButton
          size="small"
          variant="contained"
          startIcon={<MailOutlineIcon />}
          loading={remind.isPending}
          onClick={() => void sendReminders(selection)}
        >
          Send reminder
        </AppButton>
        <AppButton
          size="small"
          variant="outlined"
          startIcon={<MoreTimeIcon />}
          onClick={() => setExtending(selection)}
        >
          Extend…
        </AppButton>
      </SelectionBar>
      <QueryView query={query} loading={<PageSkeleton variant="list" />}>
        {() =>
          rows.length === 0 ? (
            <EmptyState
              icon={<AutorenewOutlinedIcon fontSize="inherit" />}
              title="Nobody here"
              description={
                window === 'ended'
                  ? 'Everyone whose access ended recently has renewed.'
                  : 'Nobody’s access ends in this period.'
              }
            />
          ) : (
            <AppDataTable
              label="Access ending"
              rows={rows}
              columns={renewalColumns(byId, now)}
              getRowId={(e) => e.id}
              getRowLabel={(e) => byId.get(e.userId)?.name ?? e.id}
              selection={{ selectedIds: selection, onChange: setSelected }}
              actions={(e) => (
                <>
                  <AppTooltip title="Email a renewal reminder">
                    <AppIconButton
                      size="small"
                      aria-label={`Remind ${byId.get(e.userId)?.name ?? 'user'}`}
                      onClick={() => void sendReminders([e.id])}
                      disabled={remind.isPending}
                    >
                      <MailOutlineIcon fontSize="small" />
                    </AppIconButton>
                  </AppTooltip>
                  <AppTooltip title="Extend access">
                    <AppIconButton
                      size="small"
                      aria-label={`Extend ${byId.get(e.userId)?.name ?? 'user'}’s access`}
                      onClick={() => setExtending([e.id])}
                    >
                      <MoreTimeIcon fontSize="small" />
                    </AppIconButton>
                  </AppTooltip>
                </>
              )}
            />
          )
        }
      </QueryView>
      {can('products.write') ? (
        <AppText variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Tip: give a personal offer code to people who ended recently from their user page.
        </AppText>
      ) : null}
      {extending ? (
        <BulkExtendDialog
          count={extending.length}
          loading={extend.isPending}
          onClose={() => setExtending(null)}
          onConfirm={async (days) => {
            const outcome = await extend.mutateAsync({ entitlementIds: extending, days })
            if (outcome.ok) {
              setResult({ label: `Extended by ${pluralize(days, 'day')}`, result: outcome.data })
              setExtending(null)
              setSelected([])
            }
          }}
        />
      ) : null}
    </AdminPage>
  )
}
