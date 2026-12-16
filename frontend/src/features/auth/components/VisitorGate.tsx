import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { useAppSelector } from '@/store'

import { selectAuthStatus } from '../store/authSlice'
import { gatedTarget, isOpenPage } from '../visitorGate'

/**
 * Visitors see every page, but **any click** on a button, link, field, tab or chip sends them to
 * `/login?next=<this page>` (they come back after logging in). Open: log in, sign up, home and legal
 * links, the theme switch and dialog close buttons. Mounted once by the site layout; does nothing
 * for signed-in users or while the session is still being restored.
 */
export function VisitorGate() {
  const status = useAppSelector(selectAuthStatus)
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()
  const active = status === 'anonymous' && !isOpenPage(pathname)

  useEffect(() => {
    if (!active) return
    const next = encodeURIComponent(pathname + search + hash)
    // Pointer/mouse down: stop menus and selects from opening and fields from taking focus.
    const block = (event: Event) => {
      if (!gatedTarget(event.target)) return
      event.preventDefault()
      event.stopPropagation()
    }
    const redirect = (event: Event) => {
      if (!gatedTarget(event.target)) return
      event.preventDefault()
      event.stopPropagation()
      void navigate(`/login?next=${next}`)
    }
    document.addEventListener('pointerdown', block, true)
    document.addEventListener('mousedown', block, true)
    document.addEventListener('click', redirect, true)
    return () => {
      document.removeEventListener('pointerdown', block, true)
      document.removeEventListener('mousedown', block, true)
      document.removeEventListener('click', redirect, true)
    }
  }, [active, navigate, pathname, search, hash])

  return null
}
