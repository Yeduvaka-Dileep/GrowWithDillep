import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, AppSearchField, AppTabs, AppText, Box, Stack } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import type { Account } from '@/features/auth'
import type { Order } from '@/features/checkout'
import { useDebounce, useDocumentTitle } from '@/hooks'
import { formatDate, formatPrice } from '@/lib/format'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { ordersSheet } from '../exports'
import { OrderDialog } from '../components/sales/OrderDialog'
import { OrderStatusChip } from '../components/sales/OrderStatusChip'
import { useAccounts } from '../hooks/useAdminData'
import { useOrders } from '../hooks/useSalesData'
import { filterOrders, type OrderFilter } from '../sales'

const FILTERS: readonly { value: OrderFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
]

function columns(accounts: ReadonlyMap<string, Account>): AppDataColumn<Order>[] {
  return [
    {
      id: 'customer',
      header: 'Customer',
      primary: true,
      render: (o) => (
        <Stack sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">{accounts.get(o.userId)?.name ?? 'Deleted user'}</AppText>
          <AppText variant="caption" color="text.secondary">
            {o.id}
          </AppText>
        </Stack>
      ),
    },
    {
      id: 'email',
      header: 'Email',
      render: (o) => (
        <AppText variant="body2" sx={{ wordBreak: 'break-all' }}>
          {accounts.get(o.userId)?.email ?? '—'}
        </AppText>
      ),
    },
    {
      id: 'phone',
      header: 'Phone',
      noWrap: true,
      render: (o) => accounts.get(o.userId)?.phone ?? '—',
    },
    {
      id: 'product',
      header: 'Product',
      render: (o) => (
        <>
          {o.productName}
          <AppText component="span" variant="body2" color="text.secondary">
            {' '}
            · {o.planLabel}
          </AppText>
        </>
      ),
    },
    { id: 'date', header: 'Date', noWrap: true, render: (o) => formatDate(o.createdAt) },
    {
      id: 'offer',
      header: 'Offer',
      showFrom: 'xl',
      render: (o) => o.couponCode ?? '—',
    },
    {
      id: 'amount',
      header: 'Amount',
      align: 'right',
      noWrap: true,
      render: (o) => formatPrice(o.amountPaise),
    },
    { id: 'status', header: 'Status', render: (o) => <OrderStatusChip status={o.status} /> },
  ]
}

export function OrdersPage() {
  useDocumentTitle('Orders')
  const query = useOrders()
  const accounts = useAccounts().data
  const [params, setParams] = useSearchParams()
  const filter = FILTERS.find((f) => f.value === params.get('status'))?.value ?? 'all'
  const [q, setQ] = useState(params.get('q') ?? '')
  const debouncedQ = useDebounce(q, 300)
  const [openId, setOpenId] = useState<string | null>(null)

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value && value !== 'all') next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const byId = useMemo(() => new Map((accounts ?? []).map((a) => [a.id, a])), [accounts])
  const all = useMemo(() => query.data ?? [], [query.data])
  const rows = useMemo(
    () => filterOrders(all, accounts ?? [], filter, debouncedQ),
    [all, accounts, filter, debouncedQ],
  )
  const counts = useMemo(
    () =>
      Object.fromEntries(FILTERS.map((f) => [f.value, filterOrders(all, [], f.value, '').length])),
    [all],
  )
  const open = all.find((o) => o.id === openId)

  return (
    <AdminPage>
      <AdminPageHeader
        title="Orders"
        subtitle="Every checkout: paid, failed and refunded. Open an order to see details or refund it."
        actions={
          <>
            <ExportExcelButton name="orders" sheets={() => [ordersSheet(rows, byId)]} />
            <AppButton variant="outlined" size="small" to="/admin/revenue">
              Revenue report
            </AppButton>
          </>
        }
      />
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        sx={{
          gap: { xs: 1, md: 2 },
          mb: 2,
          alignItems: { md: 'center' },
          borderBottom: { md: 1 },
          borderColor: { md: 'divider' },
        }}
      >
        <Box
          sx={{ borderBottom: { xs: 1, md: 0 }, borderColor: 'divider', flexGrow: 1, minWidth: 0 }}
        >
          <AppTabs<OrderFilter>
            aria-label="Order status"
            value={filter}
            onChange={(value) => setParam('status', value)}
            tabs={FILTERS.map((f) => ({
              value: f.value,
              label: `${f.label} (${counts[f.value] ?? 0})`,
            }))}
          />
        </Box>
        <AppSearchField
          size="small"
          value={q}
          onChange={(value) => {
            setQ(value)
            setParam('q', value.trim())
          }}
          label="Search order, customer, email, phone, product or code"
          sx={{ width: { xs: '100%', md: '22rem' }, flexShrink: 0, mb: { md: 1 } }}
        />
      </Stack>
      <QueryView query={query} loading={<PageSkeleton variant="list" />}>
        {() =>
          rows.length === 0 ? (
            <EmptyState
              icon={<ReceiptLongOutlinedIcon fontSize="inherit" />}
              title="No orders match"
              description="Try another search or status."
            />
          ) : (
            <AppDataTable
              label="Orders"
              rows={rows}
              columns={columns(byId)}
              getRowId={(o) => o.id}
              onRowClick={(o) => setOpenId(o.id)}
            />
          )
        }
      </QueryView>
      {open ? (
        <OrderDialog order={open} account={byId.get(open.userId)} onClose={() => setOpenId(null)} />
      ) : null}
    </AdminPage>
  )
}
