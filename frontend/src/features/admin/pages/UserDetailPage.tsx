import AddIcon from '@mui/icons-material/Add'
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router'

import { EmptyState, NotFoundView, PageSkeleton, QueryView } from '@/components/feedback'
import {
  AppAlert,
  AppButton,
  AppCard,
  AppLink,
  AppText,
  CardContent,
  Grid,
  Stack,
} from '@/components/ui'
import { ROLE_LABEL, useAuth } from '@/features/auth'
import { useDocumentTitle } from '@/hooks'

import { AdminPage } from '../components/layout/AdminPage'
import { AdminPageHeader } from '../components/layout/AdminPageHeader'
import { CouponDialog } from '../components/offers/CouponDialog'
import type { CouponFormValues } from '../components/offers/couponSchema'
import { AccessList } from '../components/users/AccessList'
import { AccountCard } from '../components/users/AccountCard'
import { AccountChips } from '../components/users/AccountChips'
import { GrantAccessDialog } from '../components/users/GrantAccessDialog'
import { UserOrders } from '../components/users/UserOrders'
import { useAccounts, useAdminUser, type AdminUserDetail } from '../hooks/useAdminData'
import { useOrders } from '../hooks/useSalesData'

export function UserDetailPage() {
  const { userId } = useParams()
  const query = useAdminUser(userId)
  return (
    <AdminPage>
      <QueryView
        query={query}
        loading={<PageSkeleton variant="detail" />}
        notFound={
          <NotFoundView title="User not found" backTo="/admin/users" backLabel="Back to users" />
        }
      >
        {(detail) => <UserDetail detail={detail} />}
      </QueryView>
    </AdminPage>
  )
}

function UserDetail({ detail: { account, entitlements } }: { detail: AdminUserDetail }) {
  useDocumentTitle(account.name)
  const { can } = useAuth()
  const accounts = useAccounts().data ?? []
  const [dialog, setDialog] = useState<'grant' | { offer: Partial<CouponFormValues> } | null>(null)
  const canGrant = can('access.grant')
  const allOrders = useOrders().data
  const orders = useMemo(
    () => (allOrders ?? []).filter((o) => o.userId === account.id),
    [allOrders, account.id],
  )

  // A one-use personal code, e.g. PRIYA42, limited to this user.
  const openOffer = () => {
    const name = (account.name.split(' ')[0] ?? 'USER').toUpperCase().replace(/[^A-Z0-9]/g, '')
    setDialog({
      offer: {
        code: `${name.slice(0, 16)}${Math.floor(10 + Math.random() * 90)}`,
        description: `Personal offer for ${account.name}`,
        userIds: [account.id],
        maxRedemptions: '1',
      },
    })
  }

  return (
    <>
      <AdminPageHeader
        title={account.name}
        back={{ to: '/admin/users', label: 'All users' }}
        subtitle={<AccountChips account={account} />}
        actions={
          <>
            {canGrant ? (
              <AppButton
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setDialog('grant')}
                disabled={account.status === 'blocked'}
              >
                Give access
              </AppButton>
            ) : null}
            {can('products.write') && !account.adminRole ? (
              <AppButton
                variant="outlined"
                startIcon={<LocalOfferOutlinedIcon />}
                onClick={openOffer}
              >
                Give an offer
              </AppButton>
            ) : null}
          </>
        }
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 5, lg: 4 }}>
          <Stack spacing={2}>
            <AccountCard account={account} />
            {account.adminRole ? (
              <AppCard>
                <CardContent>
                  <AppText variant="h6" component="h2" sx={{ mb: 1 }}>
                    Staff role
                  </AppText>
                  <AppText variant="body2" sx={{ mb: 1 }}>
                    {ROLE_LABEL[account.adminRole]}
                  </AppText>
                  {can('admins.manage') ? <AppLink to="/admin/team">Manage in Team</AppLink> : null}
                </CardContent>
              </AppCard>
            ) : null}
            {can('orders.view') ? <UserOrders account={account} orders={orders} /> : null}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 7, lg: 8 }}>
          <AppText variant="subtitle1" component="h2" sx={{ mb: 1.5, fontWeight: 700 }}>
            Access
          </AppText>
          {account.status === 'blocked' ? (
            <AppAlert severity="warning" sx={{ mb: 2 }}>
              The account is restricted, so none of this access can be used until the restriction is
              lifted.
            </AppAlert>
          ) : null}
          {entitlements.length === 0 ? (
            <EmptyState
              title="No access yet"
              description="This person has not bought anything and has not been given access."
              action={
                canGrant && account.status === 'active' ? (
                  <AppButton variant="outlined" onClick={() => setDialog('grant')}>
                    Give access
                  </AppButton>
                ) : undefined
              }
            />
          ) : (
            <AccessList entitlements={entitlements} accounts={accounts} canManage={canGrant} />
          )}
        </Grid>
      </Grid>
      {dialog === 'grant' ? (
        <GrantAccessDialog account={account} onClose={() => setDialog(null)} />
      ) : null}
      {dialog !== null && dialog !== 'grant' ? (
        <CouponDialog coupon={null} preset={dialog.offer} onClose={() => setDialog(null)} />
      ) : null}
    </>
  )
}
