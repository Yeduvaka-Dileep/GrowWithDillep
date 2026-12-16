import { useState } from 'react'

import {
  AppCard,
  AppText,
  AppTooltip,
  Box,
  CardContent,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from '@/components/ui'
import { formatDate, formatPrice } from '@/lib/format'

import type { DailyRevenue } from '../../sales'
import { RevenueTable } from './RevenueTable'

/** A clean axis maximum (1, 2 or 5 × 10ⁿ rupees) at or above the largest day. */
function niceMax(maxPaise: number): number {
  const rupees = Math.max(maxPaise / 100, 100)
  const power = 10 ** Math.floor(Math.log10(rupees))
  const step = [1, 2, 5, 10].find((m) => m * power >= rupees) ?? 10
  return step * power * 100
}

const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })
const tick = (paise: number) => `₹${compact.format(paise / 100)}`
const day = (iso: string) => formatDate(`${iso}T06:30:00.000Z`)

export type RevenueChartProps = { data: readonly DailyRevenue[]; title: string }

/**
 * Revenue per day as columns: one series in the theme's primary colour, so no legend (the title
 * names it). Each column shows its exact value on hover/focus; a table view has the same data.
 */
export function RevenueChart({ data, title }: RevenueChartProps) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const max = niceMax(Math.max(...data.map((d) => d.amountPaise), 0))
  const ticks = [max, max / 2, 0]
  const total = data.reduce((sum, d) => sum + d.amountPaise, 0)

  return (
    <AppCard>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction="row"
          sx={{
            gap: 1,
            mb: 2,
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Stack>
            <AppText variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
              {title}
            </AppText>
            <AppText variant="body2" color="text.secondary">
              {formatPrice(total)} from paid orders, by day (IST)
            </AppText>
          </Stack>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={view}
            onChange={(_, value: 'chart' | 'table' | null) => value && setView(value)}
            aria-label="Show as"
          >
            <ToggleButton value="chart">Chart</ToggleButton>
            <ToggleButton value="table">Table</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
        {view === 'table' ? (
          <RevenueTable data={data} />
        ) : (
          <Stack direction="row" sx={{ gap: 1 }}>
            {/* Y axis */}
            <Stack
              aria-hidden
              sx={{ justifyContent: 'space-between', height: (t) => t.spacing(28), pb: 2.5 }}
            >
              {ticks.map((value) => (
                <AppText
                  key={value}
                  variant="caption"
                  color="text.secondary"
                  sx={{ lineHeight: 0, textAlign: 'right' }}
                >
                  {tick(value)}
                </AppText>
              ))}
            </Stack>
            <Stack sx={{ flexGrow: 1, minWidth: 0 }}>
              <Box
                role="img"
                aria-label={`${title}: column chart. Use the Table view for exact values.`}
                sx={{ position: 'relative', height: (t) => t.spacing(25.5) }}
              >
                {ticks.map((value, i) => (
                  <Box
                    key={value}
                    aria-hidden
                    sx={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: `${(i / (ticks.length - 1)) * 100}%`,
                      borderTop: 1,
                      borderColor: 'divider',
                    }}
                  />
                ))}
                <Stack direction="row" sx={{ position: 'absolute', inset: 0, gap: 0.25 }}>
                  {data.map((d) => (
                    <AppTooltip
                      key={d.day}
                      arrow
                      title={`${day(d.day)}: ${formatPrice(d.amountPaise)} · ${d.orders} order${d.orders === 1 ? '' : 's'}`}
                    >
                      {/* The whole column height is the hover target, not just the bar. */}
                      <Box
                        tabIndex={0}
                        sx={{
                          flex: 1,
                          minWidth: 0,
                          display: 'flex',
                          alignItems: 'flex-end',
                          justifyContent: 'center',
                          outline: 'none',
                          '&:hover > *, &:focus-visible > *': { opacity: 0.75 },
                          '&:focus-visible': { bgcolor: 'action.hover' },
                        }}
                      >
                        <Box
                          sx={{
                            width: '100%',
                            maxWidth: (t) => t.spacing(3),
                            height: `${(d.amountPaise / max) * 100}%`,
                            bgcolor: 'primary.main',
                            borderTopLeftRadius: (t) => t.spacing(0.5),
                            borderTopRightRadius: (t) => t.spacing(0.5),
                          }}
                        />
                      </Box>
                    </AppTooltip>
                  ))}
                </Stack>
              </Box>
              <Stack direction="row" sx={{ justifyContent: 'space-between', pt: 0.5 }} aria-hidden>
                <AppText variant="caption" color="text.secondary">
                  {data[0] ? day(data[0].day) : ''}
                </AppText>
                <AppText variant="caption" color="text.secondary">
                  Today
                </AppText>
              </Stack>
            </Stack>
          </Stack>
        )}
      </CardContent>
    </AppCard>
  )
}
