import RemoveShoppingCartOutlinedIcon from '@mui/icons-material/RemoveShoppingCartOutlined'
import { useMemo, useState } from 'react'

import { EmptyState } from '@/components/feedback'
import { AppButton, AppChip, AppSelect, AppText, Stack } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import { hasPermission, useAuth } from '@/features/auth'
import { selectCarts } from '@/features/cart'
import { selectCoupons } from '@/features/checkout'
import { useDocumentTitle, useNow } from '@/hooks'
import { formatDate, formatPrice } from '@/lib/format'
import { useAppSelector } from '@/store'

import { CartOfferDialog } from '../components/engagement/CartOfferDialog'
import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { cartsSheet } from '../exports'
import { abandonedCarts, type AbandonedCart } from '../engagement'
import { useAccounts, useAdminProducts } from '../hooks/useAdminData'

const AGES = [
  { value: '1', label: 'Older than 1 hour' },
  { value: '24', label: 'Older than 1 day' },
  { value: '72', label: 'Older than 3 days' },
]

/** Learners who added courses but did not pay: see what they wanted and win them back with an offer. */
export function AbandonedCartsPage() {
  useDocumentTitle('Abandoned carts')
  const now = useNow()
  const { user } = useAuth()
  const carts = useAppSelector(selectCarts)
  const coupons = useAppSelector(selectCoupons)
  const accounts = useAccounts().data
  const products = useAdminProducts().data
  const [minAge, setMinAge] = useState('24')
  const [offering, setOffering] = useState<AbandonedCart | null>(null)
  const canOffer = hasPermission(user, 'access.grant')

  const rows = useMemo(
    () => abandonedCarts(carts, accounts ?? [], products ?? [], coupons, now, Number(minAge)),
    [carts, accounts, products, coupons, now, minAge],
  )
  const total = rows.reduce((sum, r) => sum + r.totalPaise, 0)

  const columns: AppDataColumn<AbandonedCart>[] = [
    {
      id: 'who',
      header: 'Learner',
      primary: true,
      render: (r) => (
        <Stack sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">{r.name}</AppText>
          <AppText variant="caption" color="text.secondary">
            {r.email}
            {r.phone ? ` · ${r.phone}` : ''}
          </AppText>
        </Stack>
      ),
    },
    {
      id: 'items',
      header: 'In the cart',
      render: (r) => r.lines.map((l) => `${l.productName} (${l.planLabel})`).join(', '),
    },
    {
      id: 'value',
      header: 'Value',
      align: 'right',
      noWrap: true,
      render: (r) => formatPrice(r.totalPaise),
    },
    {
      id: 'since',
      header: 'Waiting since',
      noWrap: true,
      showFrom: 'lg',
      render: (r) => formatDate(r.oldestAddedAt),
    },
    {
      id: 'status',
      header: 'Offer',
      render: (r) =>
        r.offerSent ? (
          <AppChip size="small" color="success" label="Offer sent" />
        ) : (
          <AppChip size="small" label="None yet" />
        ),
    },
  ]

  return (
    <AdminPage>
      <AdminPageHeader
        title="Abandoned carts"
        subtitle={`${rows.length} learners left ${formatPrice(total)} in their carts. A small personal offer often brings them back.`}
        actions={
          <>
            <ExportExcelButton name="abandoned-carts" sheets={() => [cartsSheet(rows)]} />
            <AppSelect
              size="small"
              label="Show carts"
              value={minAge}
              options={AGES}
              onChange={setMinAge}
              sx={{ minWidth: 190 }}
            />
          </>
        }
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={<RemoveShoppingCartOutlinedIcon />}
          title="No abandoned carts"
          description="Nobody has left courses waiting that long."
        />
      ) : (
        <AppDataTable
          label="Abandoned carts"
          rows={rows}
          columns={columns}
          getRowId={(r) => r.userId}
          actions={(r) =>
            canOffer ? (
              <AppButton size="small" variant="outlined" onClick={() => setOffering(r)}>
                {r.offerSent ? 'Send again' : 'Send offer'}
              </AppButton>
            ) : null
          }
        />
      )}
      {offering ? <CartOfferDialog cart={offering} onClose={() => setOffering(null)} /> : null}
    </AdminPage>
  )
}
