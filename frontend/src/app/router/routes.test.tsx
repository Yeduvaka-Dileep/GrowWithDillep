import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers/AppProviders'

import { routes } from './router'
import { withTestApi } from '@/test/api'
import { logInWithForm } from '@/test/loginForm'

withTestApi()

/** Renders the real route table with every provider, like the browser does. */
function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

describe('app routes (smoke)', () => {
  it('renders the homepage sections from site config', async () => {
    renderRoute('/')
    expect(
      await screen.findByRole('heading', { level: 1, name: /crack exams & grow your career/i }),
    ).toBeInTheDocument()
    // The hero's numbers card: value under its label, one per social network.
    expect(screen.getByText('36K+')).toBeInTheDocument()
    expect(screen.getByText('Subscribers')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Explore Courses' })).toHaveAttribute(
      'href',
      '/courses',
    )
    expect(screen.getByRole('heading', { name: 'Popular courses' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'SSC CGL 2027 — Complete Course' })).toBeInTheDocument()
  })

  it('lists only paid courses and hides drafts from visitors', async () => {
    renderRoute('/courses')
    expect(await screen.findByRole('heading', { level: 1, name: 'Courses' })).toBeInTheDocument()
    expect(screen.getByText('5 courses')).toBeInTheDocument()
    expect(screen.queryByText('Interview Basics')).not.toBeInTheDocument()
    expect(screen.queryByText(/UPSC Prelims/)).not.toBeInTheDocument()
  })

  it('lists free resources at /free-resources, and the old /free-courses address leads there', async () => {
    const router = renderRoute('/free-courses')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Free resources' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/free-resources')
    expect(screen.getByText('4 free resources')).toBeInTheDocument()
  })

  it('filters courses from the URL', async () => {
    renderRoute('/courses?category=cat_banking')
    expect(await screen.findByText('1 course')).toBeInTheDocument()
  })

  it('shows plans with prices on a paid course page', async () => {
    renderRoute('/courses/ssc-cgl-complete-2027')
    expect(
      await screen.findByRole('heading', { level: 1, name: /SSC CGL 2027/ }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('radiogroup', { name: 'Choose a plan' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /buy now/i })).toHaveAttribute(
      'href',
      '/checkout/prc_ssc_180',
    )
  })

  it('sends visitors from a protected page to login, then back after signing in', async () => {
    const router = renderRoute('/library')
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    await logInWithForm('student')
    expect(await screen.findByRole('heading', { level: 1, name: 'My Library' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/library')
    expect(screen.getByText(/ends soon/)).toBeInTheDocument()
  })

  it('renders admin-managed legal pages', async () => {
    renderRoute('/legal/refunds')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Refund policy' }),
    ).toBeInTheDocument()
  })

  it('shows a not-found page for unknown URLs', async () => {
    renderRoute('/does-not-exist')
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })
})
