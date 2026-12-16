import { keyframes } from '@emotion/react'
import type { ReactNode } from 'react'

import { Box, Stack } from '@/components/ui'
import { useReducedMotion } from '@/hooks'

const scroll = keyframes({
  from: { transform: 'translateX(0)' },
  to: { transform: 'translateX(-50%)' },
})

export type MarqueeProps = {
  /** Items with stable keys (e.g. logos). */
  items: readonly { key: string; node: ReactNode }[]
  'aria-label': string
  /** Seconds for one full loop. */
  durationSec?: number
}

/**
 * A slowly scrolling strip (pauses on hover). The list is drawn twice for a seamless loop; the copy
 * is hidden from screen readers. With reduced motion it is a plain wrapping row.
 */
export function Marquee({ items, durationSec = 30, ...rest }: MarqueeProps) {
  const reduced = useReducedMotion()
  const row = (copy: boolean) => (
    <Stack
      component="ul"
      direction="row"
      aria-hidden={copy || undefined}
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        gap: { xs: 4, md: 6 },
        pr: { xs: 4, md: 6 },
        flexShrink: 0,
        alignItems: 'center',
      }}
    >
      {items.map((item) => (
        <li key={item.key}>{item.node}</li>
      ))}
    </Stack>
  )
  if (reduced) {
    return (
      <Box
        aria-label={rest['aria-label']}
        role="region"
        sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}
      >
        {row(false)}
      </Box>
    )
  }
  return (
    <Box
      role="region"
      aria-label={rest['aria-label']}
      sx={{
        overflow: 'hidden',
        maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          width: 'max-content',
          animation: `${scroll} ${durationSec}s linear infinite`,
          '&:hover': { animationPlayState: 'paused' },
        }}
      >
        {row(false)}
        {row(true)}
      </Box>
    </Box>
  )
}
