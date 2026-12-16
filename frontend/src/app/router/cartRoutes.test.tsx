import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers/AppProviders'

import { routes } from './router'
import { withTestApi } from '@/test/api'
import { logInWithForm } from '@/test/loginForm'

withTestApi()

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

describe('cart', () => {
  it('sends a visitor to log in first, then fills the cart and pays for two courses at once', async () => {
    localStorage.clear()
    const router = renderRoute('/courses/python-for-absolute-beginners')
    await userEvent.click(await screen.findByRole('button', { name: 'Add to cart' }))
    // Visitors can look around, but every action asks them to log in and brings them back.
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(router.state.location.search).toContain('next=')
    await logInWithForm('student')
    await userEvent.click(await screen.findByRole('button', { name: 'Add to cart' }))
    expect(screen.getByRole('button', { name: 'Cart, 1 item' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'In cart — view cart' })).toBeInTheDocument()

    await router.navigate('/courses/spoken-english-confidence')
    await userEvent.click(await screen.findByRole('button', { name: 'Add to cart' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cart, 2 items' }))

    const list = await screen.findByRole('list', { name: 'Plans in your cart' })
    expect(within(list).getAllByRole('article')).toHaveLength(2)
    // Spoken English expired, so it is a fresh period; the total is both plans.
    await userEvent.click(screen.getByRole('button', { name: /^Pay ₹/ }))
    expect(
      await screen.findByText('2 courses are unlocked with one payment.', {}, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Courses unlocked' })).toHaveTextContent('Python')
    expect(screen.getByRole('button', { name: 'Cart' })).toBeInTheDocument()
  })
})
