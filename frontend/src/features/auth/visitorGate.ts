/**
 * Rules of the visitor gate: a visitor (not logged in) may look at the site, but **any click** on
 * something interactive sends them to log in (and back afterwards). These pure checks decide which
 * clicks are let through.
 */

/**
 * Pages where the gate is off: logging in, signing up, the links sent by email (password reset,
 * email check) and the legal pages.
 */
const OPEN_PAGES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/auth/complete',
  '/legal/',
]

export function isOpenPage(pathname: string): boolean {
  return OPEN_PAGES.some((page) => pathname === page || pathname.startsWith(page))
}

/** Links a visitor may follow: home, log in, sign up, legal pages, and in-page anchors. */
export function isOpenHref(href: string | null): boolean {
  if (!href) return false
  if (href.startsWith('#')) return true
  let path: string
  try {
    const url = new URL(href, window.location.origin)
    if (url.origin !== window.location.origin) return false
    path = url.pathname
  } catch {
    return false
  }
  return path === '/' || isOpenPage(path)
}

/** Everything a visitor can click or type into. */
export const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="tab"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="radio"]',
  '[role="option"]',
  '[role="combobox"]',
  '[role="menuitem"]',
  '[role="slider"]',
].join(',')

/**
 * The interactive element a visitor's click would trigger, or `null` when the click may go through
 * (nothing interactive, the theme switch and other `data-guest-ok` controls, dialog close buttons,
 * or links to open pages).
 */
export function gatedTarget(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null
  const element = target.closest(INTERACTIVE_SELECTOR)
  if (!element) return null
  if (element.closest('[data-guest-ok]')) return null
  if (/^close\b/i.test(element.getAttribute('aria-label') ?? '')) return null
  const link = element.closest('a[href]')
  if (link && isOpenHref(link.getAttribute('href'))) return null
  return element
}
