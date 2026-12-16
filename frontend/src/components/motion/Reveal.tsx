import type { ReactNode } from 'react'

import { Box, type SxProps, type Theme } from '@/components/ui'
import { useInView, useReducedMotion } from '@/hooks'

export type RevealProps = {
  children: ReactNode
  /** Delay in ms (stagger items in a row). */
  delay?: number
  sx?: SxProps<Theme>
}

/** Fades and lifts its content in when it scrolls into view. No motion for reduced-motion users. */
export function Reveal({ children, delay = 0, sx }: RevealProps) {
  const { ref, inView } = useInView<HTMLDivElement>()
  const reduced = useReducedMotion()
  const shown = inView || reduced
  return (
    <Box
      ref={ref}
      sx={[
        (theme) => ({
          opacity: shown ? 1 : 0,
          transform: shown ? 'none' : `translateY(${theme.spacing(3)})`,
          transition: reduced
            ? 'none'
            : theme.transitions.create(['opacity', 'transform'], {
                duration: 600,
                easing: theme.transitions.easing.easeOut,
                delay,
              }),
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  )
}
