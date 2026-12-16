import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers/AppProviders'
import { guestInterestsChosen } from '@/features/auth/store/guestGoalsSlice'
import { login, logout } from '@/features/auth/store/authSlice'
import { store } from '@/store'

import { routes } from './router'
import { withTestApi } from '@/test/api'

withTestApi()

async function renderAt(path: string, credentials?: { email: string; password: string }) {
  await store.dispatch(logout())
  store.dispatch(guestInterestsChosen([]))
  if (credentials) await store.dispatch(login(credentials))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

const PRIYA = { email: 'student@demo.in', password: 'Demo@1234' }

describe('personalised homepage', () => {
  beforeEach(() => localStorage.removeItem('guest_interests'))

  it('shows visitors the homepage, but any click sends them to log in and back', async () => {
    const router = await renderAt('/')
    expect(
      await screen.findByRole('heading', { level: 1, name: /crack exams & grow your career/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Offers and new batches' })).toBeInTheDocument()

    const picker = screen.getByRole('region', { name: 'What are you preparing for?' })
    await userEvent.click(within(picker).getByRole('button', { name: 'Government exams' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(router.state.location.search).toBe('?next=%2F')

    // Course links are gated too; "Log in" itself is open.
    await router.navigate('/')
    await userEvent.click(
      await screen.findByRole('link', { name: 'SSC CGL 2027 — Complete Course' }),
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })

  it('shows a learner with government and banking goals their hero and the banking offer', async () => {
    await renderAt('/', PRIYA)
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /crack ssc, railways and state exams/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'New Banking PO batch starts Monday' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Start learning today' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Questions learners ask' })).toBeInTheDocument()
  })
})
