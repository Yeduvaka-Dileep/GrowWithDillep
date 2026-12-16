import { beforeAll, beforeEach, inject } from 'vitest'

import { setAccessToken, setApiBase } from '@/api/http'
import { primeServerData, refreshServerData } from '@/api/serverData'
import { login } from '@/features/auth/store/authSlice'
import type { AppStore } from '@/store'

declare module 'vitest' {
  export interface ProvidedContext {
    /** One test API per worker (scripts/testApiServers.ts). */
    apiPorts: number[]
  }
}

/** The demo accounts of the test API (backend/e2e_server.py). */
export const ACCOUNTS = {
  admin: { email: 'admin@demo.in', password: 'Admin@1234' },
  coadmin: { email: 'coadmin@demo.in', password: 'Admin@1234' },
  student: { email: 'student@demo.in', password: 'Demo@1234' },
  member: { email: 'member@demo.in', password: 'Demo@1234' },
} as const

function apiBase() {
  const ports = inject('apiPorts')
  const worker = Number(import.meta.env.VITEST_POOL_ID ?? 1)
  return `http://127.0.0.1:${ports[(worker - 1) % ports.length]}/api/v1`
}

/** Back to the demo data, signed out. */
async function reset() {
  const base = apiBase()
  setApiBase(base)
  setAccessToken(null)
  primeServerData(null)
  const response = await fetch(`${base}/test/reset`, { method: 'POST' })
  if (!response.ok) throw new Error('Could not reset the test API.')
}

/**
 * For test files that talk to the API: points the client at this worker's test API and resets
 * its database to the demo data before the file's tests (`each`: before every test, for tests
 * that must not see each other's changes).
 */
export function withTestApi({ each = false }: { each?: boolean } = {}) {
  if (each) beforeEach(reset, 60_000)
  else beforeAll(reset, 60_000)
}

/** Loads `/bootstrap` into the store (what the app does at start-up). */
export async function loadServerData(store: AppStore) {
  await store.dispatch(refreshServerData()).unwrap()
}

/** Signs in through the real `/auth/login` and loads that user's data. */
export async function signIn(store: AppStore, who: keyof typeof ACCOUNTS) {
  return store.dispatch(login(ACCOUNTS[who])).unwrap()
}
