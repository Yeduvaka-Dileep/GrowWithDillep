import { useCallback, useEffect, useRef } from 'react'
import { useBlocker } from 'react-router'

/**
 * Warns before leaving a form with unsaved changes (FRONTEND_RULES §11): in-app navigation shows the
 * returned `blocker` (render a confirm dialog while `blocker.state === 'blocked'`); closing or
 * reloading the tab shows the browser's own prompt. Call `allowNavigation()` right before navigating
 * away after a successful save.
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  const allowRef = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && !allowRef.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])
  const allowNavigation = useCallback(() => {
    allowRef.current = true
  }, [])
  return { blocker, allowNavigation }
}
