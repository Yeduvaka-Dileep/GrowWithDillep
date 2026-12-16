import { useState, type ReactNode } from 'react'

import {
  AppAlert,
  AppButton,
  AppCheckbox,
  AppDialog,
  AppLink,
  AppText,
  AppTextField,
  Divider,
  Stack,
} from '@/components/ui'
import { useAuth, type Account } from '@/features/auth'
import type { Order } from '@/features/checkout'
import { formatDate, formatPrice } from '@/lib/format'

import { useAdminCommand } from '../../hooks/useAdminCommand'
import { useAllEntitlements } from '../../hooks/useAdminData'
import { refundOrder } from '../../store/commands/salesCommands'
import { OrderStatusChip } from './OrderStatusChip'

export type OrderDialogProps = {
  order: Order
  account: Account | undefined
  onClose: () => void
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack direction="row" sx={{ gap: 2, justifyContent: 'space-between' }}>
      <AppText variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </AppText>
      <AppText
        component="div"
        variant="body2"
        sx={{ textAlign: 'right', minWidth: 0, wordBreak: 'break-word' }}
      >
        {children}
      </AppText>
    </Stack>
  )
}

/** Order details, and a full refund for staff with `orders.refund`. */
export function OrderDialog({ order, account, onClose }: OrderDialogProps) {
  const { can } = useAuth()
  const [refunding, setRefunding] = useState(false)
  const [reason, setReason] = useState('')
  const [keepAccess, setKeepAccess] = useState(false)
  const refund = useAdminCommand(refundOrder, (result) =>
    result.removedAccess > 0
      ? `Refunded ${formatPrice(order.amountPaise)}. Access removed.`
      : `Refunded ${formatPrice(order.amountPaise)}.`,
  )
  const canRefund = can('orders.refund') && order.status === 'paid'
  const linked = (useAllEntitlements().data ?? []).filter(
    (e) => e.orderId === order.id && e.status === 'active',
  )
  const reasonOk = reason.trim().length >= 5

  return (
    <AppDialog
      open
      onClose={onClose}
      title={`Order ${order.id}`}
      actions={
        refunding ? (
          <>
            <AppButton onClick={() => setRefunding(false)} disabled={refund.isPending}>
              Back
            </AppButton>
            <AppButton
              variant="contained"
              color="error"
              loading={refund.isPending}
              disabled={!reasonOk}
              onClick={async () => {
                const outcome = await refund.mutateAsync({ orderId: order.id, reason, keepAccess })
                if (outcome.ok) onClose()
              }}
            >
              Refund {formatPrice(order.amountPaise)}
            </AppButton>
          </>
        ) : (
          <>
            {canRefund ? (
              <AppButton color="error" onClick={() => setRefunding(true)}>
                Refund…
              </AppButton>
            ) : null}
            <AppButton variant="contained" onClick={onClose}>
              Close
            </AppButton>
          </>
        )
      }
    >
      {refunding ? (
        <Stack spacing={2}>
          <AppText>
            The full {formatPrice(order.amountPaise)} goes back to {account?.name ?? 'the customer'}{' '}
            through the payment gateway.
          </AppText>
          <AppTextField
            label="Reason"
            required
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            helperText="At least 5 characters. Kept in the activity log."
          />
          <AppCheckbox
            disabled={linked.length === 0}
            label="Let them keep the access (goodwill refund)"
            checked={keepAccess}
            onChange={(event) => setKeepAccess(event.target.checked)}
          />
          {linked.length === 0 ? (
            <AppAlert severity="info">
              No active access comes from this order (it ended, or a newer purchase replaced it), so
              only the money is returned.
            </AppAlert>
          ) : keepAccess ? null : (
            <AppAlert severity="warning">
              Their access to {linked.map((e) => e.resource.title).join(', ')} ends now, including
              days left from earlier purchases of it.
            </AppAlert>
          )}
        </Stack>
      ) : (
        <Stack spacing={1.25}>
          <Row label="Status">
            <OrderStatusChip status={order.status} />
          </Row>
          <Row label="Customer">
            {account ? (
              <AppLink to={`/admin/users/${account.id}`}>{account.name}</AppLink>
            ) : (
              'Deleted user'
            )}
            {account ? (
              <AppText variant="caption" color="text.secondary" component="div">
                {account.email}
              </AppText>
            ) : null}
          </Row>
          <Row label="Product">
            {order.productName} — {order.planLabel}
          </Row>
          <Row label="Date">{formatDate(order.createdAt)}</Row>
          <Divider />
          {order.discountPaise > 0 ? (
            <>
              <Row label="Price">{formatPrice(order.amountPaise + order.discountPaise)}</Row>
              <Row label={`Offer ${order.couponCode ?? ''}`}>
                − {formatPrice(order.discountPaise)}
              </Row>
            </>
          ) : null}
          <Row label="Charged">
            <strong>{formatPrice(order.amountPaise)}</strong>
          </Row>
          <Row label="Payment ref.">{order.paymentRef ?? '— (payment not completed)'}</Row>
          {order.accessUntil ? (
            <Row label="Access until">{formatDate(order.accessUntil)}</Row>
          ) : null}
          {order.refund ? (
            <AppAlert severity="info">
              Refunded {formatPrice(order.refund.amountPaise)} on {formatDate(order.refund.at)} by{' '}
              {order.refund.byName}: {order.refund.reason}
            </AppAlert>
          ) : null}
        </Stack>
      )}
    </AppDialog>
  )
}
