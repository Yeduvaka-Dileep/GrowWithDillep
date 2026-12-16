import '@testing-library/jest-dom/vitest'

import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

// Route pages are lazy chunks; with every test file running in parallel, the first import of a
// chunk can take longer than Testing Library's 1 s default for `findBy*`.
configure({ asyncUtilTimeout: 10_000 })

// jsdom has no scrolling; React Router's ScrollRestoration calls it on every navigation.
window.scrollTo = () => undefined

// Vitest globals are off, so Testing Library cannot register its automatic cleanup: unmount here.
afterEach(() => {
  cleanup()
  sessionStorage.clear()
})

// The demo pop-up offer opens after a few seconds and would cover slow route tests: mark it seen.
beforeEach(() => localStorage.setItem('popup_seen_popup_welcome_2026', '1'))
