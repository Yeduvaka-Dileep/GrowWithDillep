import { useEffect, useRef } from 'react'

import { onSessionExpired } from '@/api/http'
import { useAppDispatch } from '@/store'

import { restoreSession, sessionExpired } from '../store/authSlice'

/**
 * Startup: restores the session from the refresh cookie and loads the site data once. Also tells
 * the API client to sign the user out here when their session ends. Renders nothing.
 */
export function AuthBootstrap() {
  const dispatch = useAppDispatch()
  const started = useRef(false)
  useEffect(() => {
    // StrictMode runs effects twice in development; the session check must run once.
    if (started.current) return
    started.current = true
    onSessionExpired(() => dispatch(sessionExpired()))
    void dispatch(restoreSession())
  }, [dispatch])
  return null
}
