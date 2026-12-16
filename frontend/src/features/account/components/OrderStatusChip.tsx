import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined'
import ReplayIcon from '@mui/icons-material/Replay'

import { AppChip } from '@/components/ui'
import type { OrderStatus } from '@/features/checkout'

const LOOK = {
  paid: { label: 'Paid', color: 'success', Icon: CheckCircleOutlinedIcon },
  refunded: { label: 'Refunded', color: 'info', Icon: ReplayIcon },
  failed: { label: 'Payment failed', color: 'error', Icon: ErrorOutlinedIcon },
} as const

/** Status with an icon and text (colour is never the only signal). */
export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const { label, color, Icon } = LOOK[status]
  return <AppChip size="small" variant="outlined" color={color} icon={<Icon />} label={label} />
}
