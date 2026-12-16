import AddIcon from '@mui/icons-material/Add'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined'
import { useState } from 'react'

import { EmptyState, PageSkeleton, QueryView } from '@/components/feedback'
import { AppButton, AppChip, AppIconButton, AppSwitch, AppText, Stack } from '@/components/ui'
import { AppDataTable, type AppDataColumn } from '@/components/ui/table'
import { couponState, describeDiscount, type Coupon, type CouponState } from '@/features/checkout'
import { useDocumentTitle, useNow } from '@/hooks'
import { formatDate } from '@/lib/format'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { ExportExcelButton } from '../components/common/ExportExcelButton'
import { offersSheet } from '../exports'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { CouponDialog } from '../components/offers/CouponDialog'
import { toCouponDraft, toCouponForm } from '../components/offers/couponSchema'
import { useAdminCommand } from '../hooks/useAdminCommand'
import { useAccounts, useAdminProducts, useCoupons } from '../hooks/useAdminData'
import { deleteCoupon, saveCoupon } from '../store/commands/offerCommands'

const STATE_CHIP: Record<
  CouponState,
  { label: string; color: 'success' | 'info' | 'default' | 'warning' }
> = {
  active: { label: 'Active', color: 'success' },
  scheduled: { label: 'Scheduled', color: 'info' },
  ended: { label: 'Ended', color: 'default' },
  used_up: { label: 'Fully used', color: 'warning' },
  off: { label: 'Off', color: 'default' },
}

export function OffersPage() {
  useDocumentTitle('Offers')
  const query = useCoupons()
  const products = useAdminProducts().data ?? []
  const accounts = useAccounts().data ?? []
  const now = useNow()
  const [editing, setEditing] = useState<{ coupon: Coupon | null } | null>(null)
  const [deleting, setDeleting] = useState<Coupon | null>(null)
  const toggle = useAdminCommand(
    saveCoupon,
    (c) => `${c.code} is now ${c.isActive ? 'active' : 'off'}.`,
  )
  const remove = useAdminCommand(deleteCoupon, 'Offer deleted.')

  const nameList = (
    ids: readonly string[],
    lookup: readonly { id: string; name: string }[],
    all: string,
  ) =>
    ids.length === 0
      ? all
      : ids.map((id) => lookup.find((x) => x.id === id)?.name ?? 'Deleted').join(', ')

  const columns: AppDataColumn<Coupon>[] = [
    {
      id: 'code',
      header: 'Offer',
      primary: true,
      render: (c) => (
        <Stack sx={{ minWidth: 0 }}>
          <AppText variant="subtitle2">{c.code}</AppText>
          <AppText variant="caption" color="text.secondary">
            {c.description}
          </AppText>
        </Stack>
      ),
    },
    { id: 'discount', header: 'Discount', render: (c) => describeDiscount(c) },
    {
      id: 'products',
      header: 'Applies to',
      showFrom: 'lg',
      render: (c) => nameList(c.productIds, products, 'All products'),
    },
    {
      id: 'users',
      header: 'For',
      showFrom: 'lg',
      render: (c) => nameList(c.userIds, accounts, 'Everyone'),
    },
    {
      id: 'dates',
      header: 'Valid',
      showFrom: 'xl',
      render: (c) =>
        c.startsAt || c.endsAt
          ? `${c.startsAt ? formatDate(c.startsAt) : 'Now'} – ${c.endsAt ? formatDate(c.endsAt) : 'no end'}`
          : 'Always',
    },
    {
      id: 'used',
      header: 'Used',
      align: 'right',
      noWrap: true,
      render: (c) =>
        `${c.redeemedBy.length}${c.maxRedemptions === null ? '' : ` / ${c.maxRedemptions}`}`,
    },
    {
      id: 'state',
      header: 'Status',
      render: (c) => {
        const chip = STATE_CHIP[couponState(c, now)]
        return <AppChip size="small" color={chip.color} label={chip.label} />
      },
    },
  ]

  return (
    <AdminPage>
      <AdminPageHeader
        title="Offers"
        subtitle="Discount codes for everyone, for some products, or for specific users."
        actions={
          <>
            <ExportExcelButton
              name="offers"
              sheets={() => [
                offersSheet(
                  query.data ?? [],
                  (id) => products.find((p) => p.id === id)?.name ?? id,
                ),
              ]}
            />
            <AppButton
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setEditing({ coupon: null })}
            >
              New offer
            </AppButton>
          </>
        }
      />
      <QueryView
        query={query}
        loading={<PageSkeleton variant="list" />}
        isEmpty={(data) => data.length === 0}
        empty={
          <EmptyState
            icon={<LocalOfferOutlinedIcon fontSize="inherit" />}
            title="No offers yet"
            description="Create a code like WELCOME20 to give users a discount."
          />
        }
      >
        {(coupons) => (
          <AppDataTable
            label="Offers"
            rows={coupons}
            columns={columns}
            getRowId={(c) => c.id}
            actions={(c) => (
              <>
                <AppSwitch
                  label={<AppText variant="body2">On</AppText>}
                  checked={c.isActive}
                  disabled={toggle.isPending}
                  onChange={(event) =>
                    void toggle.mutateAsync({
                      ...toCouponDraft(c.id, toCouponForm(c)),
                      isActive: event.target.checked,
                    })
                  }
                  slotProps={{ input: { 'aria-label': `${c.code} active` } }}
                />
                <AppIconButton
                  aria-label={`Edit ${c.code}`}
                  onClick={() => setEditing({ coupon: c })}
                >
                  <EditOutlinedIcon />
                </AppIconButton>
                <AppIconButton
                  aria-label={`Delete ${c.code}`}
                  color="error"
                  onClick={() => setDeleting(c)}
                >
                  <DeleteOutlinedIcon />
                </AppIconButton>
              </>
            )}
          />
        )}
      </QueryView>
      {editing ? <CouponDialog coupon={editing.coupon} onClose={() => setEditing(null)} /> : null}
      <ConfirmDialog
        open={deleting !== null}
        title="Delete this offer?"
        message={`${deleting?.code} will stop working immediately. Orders that already used it are not affected.`}
        confirmLabel="Delete offer"
        destructive
        loading={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting && (await remove.mutateAsync({ id: deleting.id })).ok) setDeleting(null)
        }}
      />
    </AdminPage>
  )
}
