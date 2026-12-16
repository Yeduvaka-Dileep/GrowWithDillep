import { AppChip } from '@/components/ui'
import type { OrderStatus } from '@/features/checkout'

const CHIP: Record<OrderStatus, { label: string; color: 'success' | 'error' | 'default' }> = {
  paid: { label: 'Paid', color: 'success' },
  failed: { label: 'Failed', color: 'error' },
  refunded: { label: 'Refunded', color: 'default' },
}

export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const chip = CHIP[status]
  return <AppChip size="small" variant="outlined" color={chip.color} label={chip.label} />
}
