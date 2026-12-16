import { screen } from '@testing-library/react'
import type { ComponentType } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'

import { makeStore } from '@/store'
import { renderWithProviders } from '@/test/render'

import { login, restoreSession } from '../store/authSlice'
import { RequireAdmin, RequireAuth } from './guards'
import { withTestApi } from '@/test/api'

withTestApi()

const protectedRoutes = (Guard: ComponentType) => [
  {
    element: <Guard />,
    children: [{ path: '/library', element: <p>Secret library</p> }],
  },
  { path: '/login', element: <p>Login page</p> },
]

describe('RequireAuth', () => {
  beforeEach(() => sessionStorage.clear())

  it('sends visitors to login with a return path', async () => {
    const store = makeStore()
    await store.dispatch(restoreSession())
    const { router } = renderWithProviders(<p>unused</p>, {
      route: '/library?tab=expired',
      store,
      path: '/unused',
      routes: protectedRoutes(RequireAuth),
    })
    expect(await screen.findByText('Login page')).toBeInTheDocument()
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent('/library?tab=expired')}`)
  })

  it('shows the page to signed-in users', async () => {
    const store = makeStore()
    await store.dispatch(login({ email: 'student@demo.in', password: 'Demo@1234' }))
    renderWithProviders(<p>unused</p>, {
      route: '/library',
      store,
      path: '/unused',
      routes: protectedRoutes(RequireAuth),
    })
    expect(await screen.findByText('Secret library')).toBeInTheDocument()
  })

  it('waits (no redirect) while the session is still being restored', () => {
    renderWithProviders(<p>unused</p>, {
      route: '/library',
      path: '/unused',
      routes: protectedRoutes(RequireAuth),
    })
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
  })
})

describe('RequireAdmin', () => {
  beforeEach(() => sessionStorage.clear())

  it('shows a 404 to signed-in non-admins', async () => {
    const store = makeStore()
    await store.dispatch(login({ email: 'student@demo.in', password: 'Demo@1234' }))
    renderWithProviders(<p>unused</p>, {
      route: '/library',
      store,
      path: '/unused',
      routes: protectedRoutes(RequireAdmin),
    })
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })

  it('lets admins in', async () => {
    const store = makeStore()
    await store.dispatch(login({ email: 'admin@demo.in', password: 'Admin@1234' }))
    renderWithProviders(<p>unused</p>, {
      route: '/library',
      store,
      path: '/unused',
      routes: protectedRoutes(RequireAdmin),
    })
    expect(await screen.findByText('Secret library')).toBeInTheDocument()
  })
})
