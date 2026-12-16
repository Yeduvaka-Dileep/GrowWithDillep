import { AppText, Box } from '@/components/ui'

import type { HeroStat } from '../../types'
import { HeroIconView } from './heroIcons'

/** The hero's numbers in one white card across its foot, split by thin lines (wraps to rows on phones). */
export function HeroStats({ stats }: { stats: HeroStat[] }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(2, 1fr)',
          sm: `repeat(${Math.min(stats.length, 3)}, 1fr)`,
          md: `repeat(${stats.length}, 1fr)`,
        },
        rowGap: 3,
        py: { xs: 3, md: 3.5 },
        px: { xs: 1, md: 2 },
        bgcolor: 'background.paper',
        borderRadius: 4,
        boxShadow: 4,
      }}
    >
      {stats.map((stat, index) => (
        <Box
          key={`${stat.label}-${index}`}
          sx={{
            display: 'flex',
            flexDirection: 'column-reverse',
            alignItems: 'center',
            textAlign: 'center',
            px: 1,
            borderLeft: { md: index === 0 ? 0 : 1 },
            borderColor: { md: 'divider' },
          }}
        >
          <AppText component="dt" variant="body2" color="text.secondary">
            {stat.label}
          </AppText>
          <AppText
            component="dd"
            variant="h5"
            sx={{
              m: 0,
              fontWeight: 800,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <HeroIconView icon={stat.icon} coloured fontSize="large" />
            {stat.value}
          </AppText>
        </Box>
      ))}
    </Box>
  )
}
