import { useEffect, type RefObject } from 'react'

import { notify } from '@/components/ui'

import { isBlockedShortcut } from '../utils'

const MESSAGE =
  'Paid course content can only be viewed here. Downloading and printing are turned off.'

/**
 * Best-effort guards on **paid** content (FRONTEND_RULES §17): no right-click menu, no copy or
 * drag, and the print / save / view-source shortcuts are blocked while the viewer is open. Printing
 * from the browser menu prints a notice instead (see `ProtectedFrame`). The real protection is on
 * the server: originals never reach the browser, pages and segments are short-lived and
 * watermarked.
 */
export function useContentProtection(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const element = ref.current
    if (!enabled || !element) return
    const block = (event: Event) => event.preventDefault()
    const onKey = (event: KeyboardEvent) => {
      if (!isBlockedShortcut(event)) return
      event.preventDefault()
      notify.warning(MESSAGE)
    }
    const events = ['contextmenu', 'copy', 'cut', 'dragstart'] as const
    for (const name of events) element.addEventListener(name, block)
    window.addEventListener('keydown', onKey)
    return () => {
      for (const name of events) element.removeEventListener(name, block)
      window.removeEventListener('keydown', onKey)
    }
  }, [ref, enabled])
}
