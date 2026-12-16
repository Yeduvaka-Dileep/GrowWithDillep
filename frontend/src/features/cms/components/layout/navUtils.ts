import type { NavLink } from '../../types'

/** "/" is active only on the home page; other links also match their sub-pages. */
export function isActivePath(to: string, pathname: string): boolean {
  const path = to.split('?')[0] ?? to
  return path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`)
}

export function visibleLinks(links: readonly NavLink[], isAuthenticated: boolean): NavLink[] {
  return links.filter((link) => {
    if (link.audience === 'members') return isAuthenticated
    if (link.audience === 'guests') return !isAuthenticated
    return true
  })
}
