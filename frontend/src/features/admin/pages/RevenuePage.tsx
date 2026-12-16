import { useSearchParams } from 'react-router'

import { PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, Grid, ToggleButton, ToggleButtonGroup } from '@/components/ui'
import { useAuth } from '@/features/auth'
import { useDocumentTitle } from '@/hooks'
import { formatPrice, pluralize } from '@/lib/format'

import { StatCard } from '../components/common/StatCard'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { revenueSheets } from '../exports'
import { RevenueChart } from '../components/sales/RevenueChart'
import { TopProducts } from '../components/sales/TopProducts'
import { useRevenueReport, type RevenueReport } from '../hooks/useSalesData'
import { changeLabel } from '../sales'

const percent = (value: number | null) => (value === null ? '—' : `${Math.round(value * 100)}%`)

function Tiles({ report: { summary: s, renewals } }: { report: RevenueReport }) {
  const change = changeLabel(s.last30Paise, s.previous30Paise)
  const tiles = [
    {
      label: 'Today',
      value: formatPrice(s.todayPaise),
      hint: pluralize(s.todayOrders, 'paid order'),
    },
    {
      label: 'This month',
      value: formatPrice(s.monthPaise),
      hint: pluralize(s.monthOrders, 'paid order'),
    },
    {
      label: 'Last 30 days',
      value: formatPrice(s.last30Paise),
      hint: `${change ? `${change} vs the 30 days before` : 'Nothing to compare yet'} · avg ${formatPrice(s.averagePaise)}`,
    },
    {
      label: 'Refunds',
      value: formatPrice(s.refunded30Paise),
      hint: `${pluralize(s.refunds30, 'refund')} in 30 days`,
      to: '/admin/orders?status=refunded',
    },
    {
      label: 'Payment success',
      value: percent(s.paymentSuccess),
      hint: 'Checkouts that were paid, 30 days',
      to: '/admin/orders?status=failed',
    },
    {
      label: 'Renewal rate',
      value: percent(renewals.rate),
      hint: `${renewals.renewed} of ${renewals.ended} plans that ended in 90 days were bought again`,
      to: '/admin/renewals',
    },
  ]
  return (
    <>
      {tiles.map((tile) => (
        <Grid key={tile.label} size={{ xs: 6, md: 4, xl: 2 }}>
          <StatCard {...tile} />
        </Grid>
      ))}
    </>
  )
}

export function RevenuePage() {
  useDocumentTitle('Revenue')
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const days = params.get('days') === '90' ? 90 : 30
  const report = useRevenueReport(days)

  return (
    <AdminPage>
      <AdminPageHeader
        title="Revenue"
        subtitle="Money from paid orders after offers and refunds. Days are in Indian time."
        actions={
          <>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={String(days)}
              aria-label="Period"
              onChange={(_, value: string | null) => {
                if (value) setParams(value === '30' ? {} : { days: value }, { replace: true })
              }}
            >
              <ToggleButton value="30">30 days</ToggleButton>
              <ToggleButton value="90">90 days</ToggleButton>
            </ToggleButtonGroup>
            <ExportExcelButton
              name={`revenue-${days}-days`}
              disabled={!report.data}
              sheets={() => (report.data ? revenueSheets(report.data) : [])}
            />
            {can('orders.view') ? (
              <AppButton variant="outlined" size="small" to="/admin/orders">
                All orders
              </AppButton>
            ) : null}
          </>
        }
      />
      <QueryView query={report} loading={<PageSkeleton variant="grid" count={6} />}>
        {(r) => (
          <Grid container spacing={2}>
            <Tiles report={r} />
            <Grid size={{ xs: 12, lg: 8 }}>
              <RevenueChart data={r.daily} title={`Revenue, last ${days} days`} />
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <TopProducts items={r.top} period={`Last ${days} days`} />
            </Grid>
          </Grid>
        )}
      </QueryView>
    </AdminPage>
  )
}
