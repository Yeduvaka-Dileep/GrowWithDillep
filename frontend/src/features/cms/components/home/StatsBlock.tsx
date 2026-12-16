import { CountUp } from '@/components/motion'
import { AppText, Box } from '@/components/ui'

import type { StatsSection } from '../../types'
import { formatStat } from '../../utils'
import { SectionShell } from './SectionShell'

export function StatsBlock({ section }: { section: StatsSection }) {
  return (
    <SectionShell id={section.id} title={section.heading}>
      <Box
        component="dl"
        sx={{
          m: 0,
          display: 'grid',
          gap: 3,
          gridTemplateColumns: {
            xs: 'repeat(2, 1fr)',
            md: `repeat(${Math.min(section.items.length, 4)}, 1fr)`,
          },
        }}
      >
        {section.items.map((item) => (
          <Box
            key={item.id}
            sx={{ display: 'flex', flexDirection: 'column-reverse', textAlign: 'center' }}
          >
            <AppText component="dt" color="text.secondary">
              {item.label}
            </AppText>
            <AppText component="dd" variant="h3" color="primary" sx={{ m: 0, fontWeight: 800 }}>
              <CountUp value={item.value} suffix={item.suffix} format={formatStat} />
            </AppText>
          </Box>
        ))}
      </Box>
    </SectionShell>
  )
}
