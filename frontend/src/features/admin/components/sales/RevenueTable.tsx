import { AppDataTable } from '@/components/ui/table'
import { formatDate, formatPrice } from '@/lib/format'

import type { DailyRevenue } from '../../sales'

/** The revenue chart's data as a table (newest day first). */
export function RevenueTable({ data }: { data: readonly DailyRevenue[] }) {
  return (
    <AppDataTable
      label="Revenue by day"
      rows={[...data].reverse()}
      getRowId={(d) => d.day}
      sx={{ maxHeight: (t) => t.spacing(40), boxShadow: 'none' }}
      columns={[
        {
          id: 'day',
          header: 'Day',
          primary: true,
          render: (d) => formatDate(`${d.day}T06:30:00.000Z`),
        },
        { id: 'orders', header: 'Paid orders', align: 'right', render: (d) => d.orders },
        {
          id: 'amount',
          header: 'Revenue',
          align: 'right',
          noWrap: true,
          render: (d) => formatPrice(d.amountPaise),
        },
      ]}
    />
  )
}
