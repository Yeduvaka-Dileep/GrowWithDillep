import { useEffect, useState } from 'react'

/**
 * The current time as epoch ms, refreshed every `intervalMs`. Used by expiry countdowns so a page
 * left open still flips to "Expired" at the right moment (expiry is always computed live).
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
  return now
}
