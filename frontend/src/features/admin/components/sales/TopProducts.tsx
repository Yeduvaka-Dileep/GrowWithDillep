import { AppCard, AppLinearProgress, AppText, CardContent, Stack } from '@/components/ui'
import { formatPrice, pluralize } from '@/lib/format'

import type { ProductSales } from '../../sales'

/** Best sellers by revenue, with each one's share of the period's revenue. */
export function TopProducts({ items, period }: { items: readonly ProductSales[]; period: string }) {
  return (
    <AppCard sx={{ height: '100%' }}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
          Top-selling products
        </AppText>
        <AppText variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {period}, by revenue
        </AppText>
        {items.length === 0 ? (
          <AppText color="text.secondary">No sales in this period.</AppText>
        ) : (
          <Stack component="ol" spacing={1.75} sx={{ p: 0, m: 0, listStyle: 'none' }}>
            {items.slice(0, 6).map((p) => (
              <Stack component="li" key={p.productId} spacing={0.5}>
                <Stack direction="row" sx={{ gap: 1, justifyContent: 'space-between' }}>
                  <AppText variant="body2" noWrap sx={{ minWidth: 0, fontWeight: 600 }}>
                    {p.productName}
                  </AppText>
                  <AppText variant="body2" sx={{ flexShrink: 0 }}>
                    {formatPrice(p.revenuePaise)}
                  </AppText>
                </Stack>
                <AppLinearProgress
                  variant="determinate"
                  value={p.share * 100}
                  aria-label={`${p.productName}: ${Math.round(p.share * 100)}% of revenue`}
                  sx={{ height: (t) => t.spacing(0.75), borderRadius: 1 }}
                />
                <AppText variant="caption" color="text.secondary">
                  {pluralize(p.orders, 'order')} · {Math.round(p.share * 100)}% of revenue
                </AppText>
              </Stack>
            ))}
          </Stack>
        )}
      </CardContent>
    </AppCard>
  )
}
