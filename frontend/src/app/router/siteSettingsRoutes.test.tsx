import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers/AppProviders'
import { login, logout } from '@/features/auth/store/authSlice'
import { store } from '@/store'

import { routes } from './router'
import { withTestApi } from '@/test/api'

withTestApi()

async function renderAs(email: string, password: string, path: string) {
  await store.dispatch(logout())
  await store.dispatch(login({ email, password }))
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return router
}

describe('site settings (co-admin)', () => {
  it('adds a FAQ block to the homepage and it goes live on save', async () => {
    const router = await renderAs('coadmin@demo.in', 'Admin@1234', '/admin/site')
    await userEvent.click(await screen.findByRole('button', { name: 'Add block' }))
    await userEvent.click(screen.getByRole('menuitem', { name: /Questions \(FAQ\)/ }))

    const heading = screen.getByLabelText('Heading')
    await userEvent.clear(heading)
    await userEvent.paste('Exam day questions')
    await userEvent.click(screen.getByRole('button', { name: 'Add question' }))
    await userEvent.click(screen.getByLabelText('Question'))
    await userEvent.paste('What should I carry?')
    await userEvent.click(screen.getByLabelText('Answer'))
    await userEvent.paste('Your admit card and a photo ID.')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Homepage saved. It is live now.')).toBeInTheDocument()

    await act(() => router.navigate('/'))
    expect(await screen.findByRole('heading', { name: 'Exam day questions' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'What should I carry?' })).toBeInTheDocument()
  }, 40_000)

  it('shows every settings tab', async () => {
    await renderAs('coadmin@demo.in', 'Admin@1234', '/admin/site?tab=popup')
    expect(await screen.findByRole('heading', { name: 'Pop-up offer' })).toBeInTheDocument()
    for (const name of [
      'Homepage',
      'Brand & logo',
      'Footer & contact',
      'Search & sharing',
      'Legal pages',
    ]) {
      expect(screen.getByRole('tab', { name })).toBeInTheDocument()
    }
  })
})
