import { useMediaQuery } from '@/components/ui'

/** True when the user asked the system for less motion: no autoplay, no animations. */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true })
}
