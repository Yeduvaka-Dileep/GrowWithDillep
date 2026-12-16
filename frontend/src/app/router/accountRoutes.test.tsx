import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers/AppProviders'
import { login, logout, selectCurrentUser } from '@/features/auth/store/authSlice'
import { store } from '@/store'

import { routes } from './router'
import { withTestApi } from '@/test/api'

withTestApi()

async function renderAt(path: string, credentials?: { email: string; password: string }) {
  await store.dispatch(logout())
  if (credentials) await store.dispatch(login(credentials))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

const STUDENT = { email: 'student@demo.in', password: 'Demo@1234' }

describe('learner account', () => {
  beforeEach(() => sessionStorage.clear())

  it('signs up with a mobile number, then asks for goals and opens the dashboard', async () => {
    const router = await renderAt('/register?next=/account')
    await userEvent.type(await screen.findByLabelText(/full name/i), 'Kavya Rao')
    await userEvent.type(screen.getByLabelText(/^email/i), 'kavya@example.in')
    await userEvent.type(screen.getByLabelText(/mobile number/i), '9876543210')
    await userEvent.type(screen.getByLabelText(/^password/i), 'Secret@123')
    await userEvent.type(screen.getByLabelText(/confirm password/i), 'Secret@123')
    await userEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('heading', { name: /tell us your goal/i })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    expect(await screen.findByText('Pick at least one goal')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Government exams' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Hi, Kavya' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/account')
    expect(screen.getByRole('heading', { name: 'Picked for your goal' })).toBeInTheDocument()
    expect(screen.getByText('Based on: Government exams')).toBeInTheDocument()
  })

  it('shows the student their courses, an ending-soon warning and orders', async () => {
    await renderAt('/account', STUDENT)
    expect(await screen.findByRole('heading', { level: 1, name: 'Hi, Priya' })).toBeInTheDocument()
    expect(screen.getByText(/Preparing for SSC CGL 2027/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Continue learning' })).toBeInTheDocument()
    expect(screen.getAllByText(/ends in 4 days/).length).toBeGreaterThan(0)
  })

  it('lists the payment history with filters and opens a receipt', async () => {
    const router = await renderAt('/account/orders?status=paid', STUDENT)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Orders & payments' }),
    ).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Orders' })
    const items = within(list).getAllByRole('listitem')
    expect(items.length).toBeGreaterThan(0)
    expect(within(list).queryByText('Payment failed')).not.toBeInTheDocument()
    await userEvent.click(within(items[0] as HTMLElement).getByRole('link', { name: 'Receipt' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Receipt' })).toBeInTheDocument()
    expect(router.state.location.pathname).toMatch(/^\/account\/orders\/ord_/)
    expect(screen.getByText(/Priya Sharma · student@demo.in/)).toBeInTheDocument()
  })

  it('edits the profile details and asks for the password to change the email', async () => {
    await renderAt('/account/profile', STUDENT)
    const name = await screen.findByLabelText(/full name/i)
    await userEvent.clear(name)
    await userEvent.type(name, 'Priya S')
    const email = screen.getByLabelText(/^email/i)
    await userEvent.clear(email)
    await userEvent.type(email, 'priya.new@example.in')
    await userEvent.click(screen.getByRole('button', { name: 'Save details' }))
    expect(
      await screen.findByText('Enter your current password to change the email'),
    ).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(/current password/i), 'Demo@1234')
    await userEvent.click(screen.getByRole('button', { name: 'Save details' }))
    expect(await screen.findByText('Your details are saved.')).toBeInTheDocument()
    expect(selectCurrentUser(store.getState())).toMatchObject({
      name: 'Priya S',
      email: 'priya.new@example.in',
    })
  })

  it('keeps account pages behind login', async () => {
    await renderAt('/account/orders')
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })
})
