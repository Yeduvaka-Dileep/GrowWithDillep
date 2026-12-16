import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers/AppProviders'
import { login, logout } from '@/features/auth/store/authSlice'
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

const PRIYA = { email: 'student@demo.in', password: 'Demo@1234' }

describe('learner engagement', () => {
  it('searches the exam calendar from the URL and asks visitors to log in for reminders', async () => {
    const router = await renderAt('/exams?q=ibps')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Exam calendar' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'IBPS PO 2027' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'SSC CGL 2027' })).not.toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Remind me' })[0]!)
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('shows Prompt studio to visitors and asks them to log in before copying', async () => {
    const router = await renderAt('/prompts')
    expect(
      await screen.findByRole('heading', { level: 1, name: /prompt studio/i }),
    ).toBeInTheDocument()
    await userEvent.click(
      (await screen.findAllByRole('button', { name: /^Fill in and copy Personal study plan/ }))[0]!,
    )
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })

  it('has no job alerts page any more', async () => {
    await renderAt('/jobs')
    expect(await screen.findByText(/page not found/i)).toBeInTheDocument()
  })

  it('shows a learner their alerts in the bell, marks them read and clears them', async () => {
    await renderAt('/', PRIYA)
    await userEvent.click(
      await screen.findByRole('button', { name: /^Notifications, \d+ unread$/ }),
    )
    const list = await screen.findByRole('list', { name: 'Notifications' })
    expect(
      within(list).getByText('SSC CGL 2027: last date to apply is in 4 days'),
    ).toBeInTheDocument()
    expect(
      within(list).getByText('Your access to Banking PO — Prelims + Mains ends in 4 days'),
    ).toBeInTheDocument()
    expect(within(list).getByText('Free SSC CGL mock test this Sunday')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Mark all as read' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeDisabled(),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Clear all' }))
    expect(await screen.findByText('You are all caught up.')).toBeInTheDocument()
  })

  it('has no separate notifications page', async () => {
    await renderAt('/notifications', PRIYA)
    expect(await screen.findByText(/page not found/i)).toBeInTheDocument()
  })

  it('lets a buyer review a course; it waits for approval', async () => {
    await renderAt('/courses/ssc-cgl-complete-2027', PRIYA)
    expect(await screen.findByRole('heading', { name: 'Learner reviews' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Write a review' }))
    // fireEvent: MUI Rating reads the pointer position (no layout in jsdom) on user-event's mouse moves.
    fireEvent.click(screen.getByRole('radio', { name: '5 Stars' }))
    await userEvent.click(screen.getByLabelText('Your review'))
    await userEvent.paste('The mock tests are exactly like the real exam. Very helpful.')
    await userEvent.click(screen.getByRole('button', { name: 'Submit review' }))
    expect(await screen.findByText('Your review is waiting for approval.')).toBeInTheDocument()
  }, 40_000)

  it('lets a co-admin win back an abandoned cart with a personal offer', async () => {
    await renderAt('/admin/carts', { email: 'coadmin@demo.in', password: 'Admin@1234' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Abandoned carts' }),
    ).toBeInTheDocument()
    const sendButtons = await screen.findAllByRole('button', { name: 'Send offer' })
    await userEvent.click(sendButtons[0]!)
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Send offer' }))
    expect(await screen.findByText(/^Offer CART\w+ sent to /)).toBeInTheDocument()
    expect(await screen.findByText('Offer sent')).toBeInTheDocument()
  }, 40_000)
})
