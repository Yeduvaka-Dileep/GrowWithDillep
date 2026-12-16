import { useEffect, useState } from 'react'

import { Box } from '@/components/ui'
import { useInView, useReducedMotion } from '@/hooks'

export type CountUpProps = {
  value: number
  /** Formats the running number (e.g. Indian digit grouping). */
  format: (value: number) => string
  suffix?: string
  durationMs?: number
}

/**
 * A number that counts up from 0 when it scrolls into view. Screen readers get the final value at
 * once (the animated text is hidden from them).
 */
export function CountUp({ value, format, suffix = '', durationMs = 1400 }: CountUpProps) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.4)
  const reduced = useReducedMotion()
  const canAnimate =
    !reduced &&
    typeof IntersectionObserver !== 'undefined' &&
    typeof requestAnimationFrame !== 'undefined'
  const [current, setCurrent] = useState(canAnimate ? 0 : value)

  useEffect(() => {
    if (!canAnimate || !inView) return
    let frame = 0
    const start = performance.now()
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / durationMs)
      // Ease out: fast at first, gentle at the end.
      setCurrent(value * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [canAnimate, inView, value, durationMs])

  return (
    <Box component="span" ref={ref}>
      <Box component="span" aria-hidden>
        {format(canAnimate ? current : value)}
        {suffix}
      </Box>
      <Box component="span" sx={visuallyHidden}>
        {format(value)}
        {suffix}
      </Box>
    </Box>
  )
}

const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const
