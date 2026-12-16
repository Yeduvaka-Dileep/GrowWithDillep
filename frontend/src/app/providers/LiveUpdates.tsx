import { useEffect } from 'react'

import { api } from '@/api/http'
import { latestServerData, refreshServerData } from '@/api/serverData'
import { useAppDispatch } from '@/store'

/** How often an open, visible page asks whether something changed. */
export const CHECK_EVERY_MS = 15_000

/**
 * Keeps open pages in step with the server: an admin's change (homepage, prices, announcement…)
 * shows up for everyone within seconds, without reloading. A tiny request compares version marks;
 * the data itself is loaded again only when the mark changed. Checks also when the page becomes
 * visible or the connection returns, and rests while the page is hidden. Renders nothing.
 */
export function LiveUpdates() {
  const dispatch = useAppDispatch()
  useEffect(() => {
    let isChecking = false
    const check = async () => {
      if (isChecking || document.visibilityState === 'hidden') return
      isChecking = true
      try {
        const before = latestServerData()
        const { version } = await api.get<{ version: string }>('/bootstrap/version')
        const current = latestServerData()
        // Loaded again meanwhile (login, a save): this answer may be about the old data.
        if (current === before && version !== current?.version) await dispatch(refreshServerData())
      } catch {
        // Offline or the server restarts: the next check tries again.
      } finally {
        isChecking = false
      }
    }
    const onWake = () => void check()
    const timer = setInterval(onWake, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', onWake)
    window.addEventListener('focus', onWake)
    window.addEventListener('online', onWake)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onWake)
      window.removeEventListener('focus', onWake)
      window.removeEventListener('online', onWake)
    }
  }, [dispatch])
  return null
}
