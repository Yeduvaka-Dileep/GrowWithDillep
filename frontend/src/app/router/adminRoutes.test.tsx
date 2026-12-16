import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { AppProviders } from '@/app/providers/AppProviders'
import { login, logout } from '@/features/auth/store/authSlice'
import { store } from '@/store'

import { routes } from './router'
import { withTestApi } from '@/test/api'

withTestApi()

/** Signs in on the app store, then renders the real route table (like routes.test.tsx). */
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

const OWNER = ['admin@demo.in', 'Admin@1234'] as const
const CO_ADMIN = ['coadmin@demo.in', 'Admin@1234'] as const

async function openNav() {
  await userEvent.click(await screen.findByRole('button', { name: 'Open admin menu' }))
  return screen.findByRole('navigation', { name: 'Admin' })
}

describe('admin panel routes', () => {
  it('shows a 404 to learners', async () => {
    await renderAs('student@demo.in', 'Demo@1234', '/admin')
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })

  it('shows the owner the dashboard with user counts and every section', async () => {
    await renderAs(...OWNER, '/admin')
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Users' }).closest('.MuiCard-root')).toHaveTextContent(
      '13',
    )
    const nav = await openNav()
    expect(within(nav).getByRole('link', { name: 'Team (co-admins)' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Courses' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Offers' })).toBeInTheDocument()
  })

  it('hides owner-only sections from co-admins, and their URLs are 404', async () => {
    await renderAs(...CO_ADMIN, '/admin')
    const nav = await openNav()
    expect(within(nav).getByRole('link', { name: 'Users & access' })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Team (co-admins)' })).not.toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Offers' })).not.toBeInTheDocument()
    // Co-admins see sales and renewals, and manage courses (with prices), prompts and the site.
    expect(within(nav).getByRole('link', { name: 'Orders' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Renewals' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Site settings' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Courses' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Prompt studio' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
  })

  it('lets a co-admin open site settings and the course editor', async () => {
    await renderAs(...CO_ADMIN, '/admin/site')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Site settings' }),
    ).toBeInTheDocument()
  })

  it('lets a co-admin manage Prompt studio', async () => {
    await renderAs(...CO_ADMIN, '/admin/prompts')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Prompt studio' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add prompt' }))
    expect(await screen.findByRole('dialog', { name: 'Add a prompt' })).toBeInTheDocument()
  })

  it('lets a co-admin create a course', async () => {
    await renderAs(...CO_ADMIN, '/admin/courses/new')
    expect(await screen.findByRole('button', { name: 'Create course' })).toBeInTheDocument()
  })

  it('shows the owner revenue with a table view of the chart', async () => {
    await renderAs(...OWNER, '/admin/revenue')
    expect(await screen.findByRole('heading', { level: 1, name: 'Revenue' })).toBeInTheDocument()
    expect(screen.getByText('Renewal rate')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Table' }))
    expect(screen.getByRole('list', { name: 'Revenue by day' })).toBeInTheDocument()
  })

  it('filters orders by status from the URL', async () => {
    await renderAs(...OWNER, '/admin/orders?status=refunded')
    expect(await screen.findByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Orders' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(list).toHaveTextContent('Meera Pillai')
  })

  it('offers an Excel export of reports to the admin and co-admins', async () => {
    await renderAs(...CO_ADMIN, '/admin/orders')
    expect(await screen.findByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export to Excel' })).toBeInTheDocument()
  })

  it('searches products and selects or clears them all in the offer form', async () => {
    await renderAs(...OWNER, '/admin/offers')
    await userEvent.click(await screen.findByRole('button', { name: 'New offer' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Select all Products' }))
    expect(within(dialog).getByText(/^Products \(5 selected\)/)).toBeInTheDocument()
    await userEvent.type(
      within(dialog).getByRole('searchbox', { name: 'Search Products' }),
      'python',
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Deselect all Products' }))
    expect(within(dialog).getByText(/^Products \(4 selected\)/)).toBeInTheDocument()
  })

  it('blocks a co-admin from the team page', async () => {
    await renderAs(...CO_ADMIN, '/admin/team')
    expect(await screen.findByText('Page not found')).toBeInTheDocument()
  })

  it('lists every course for the owner, including drafts', async () => {
    await renderAs(...OWNER, '/admin/courses')
    expect(await screen.findByRole('heading', { level: 1, name: 'Courses' })).toBeInTheDocument()
    expect(screen.getByText('UPSC Prelims 2027 (in preparation)')).toBeInTheDocument()
    expect(screen.getByText('6 courses')).toBeInTheDocument()
    // Free resources have their own module.
    expect(screen.queryByText('Previous Year Papers — SSC & Banking')).not.toBeInTheDocument()
  })

  it('lets a co-admin add, edit and delete free resources in their own module', async () => {
    await renderAs(...CO_ADMIN, '/admin/free-resources')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Free resources' }),
    ).toBeInTheDocument()
    expect(screen.getByText('4 free resources')).toBeInTheDocument()
    expect(screen.queryByText('Python for Absolute Beginners')).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Actions for Previous Year Papers — SSC & Banking' }),
    )
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'Delete this free resource permanently?',
    })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete free resource' }))
    expect(await screen.findByText('3 free resources')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'New free resource' }))
    expect(await screen.findByRole('button', { name: 'Create free resource' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Plans & prices' })).not.toBeInTheDocument()
  })

  it('validates the new-course form before saving', async () => {
    await renderAs(...OWNER, '/admin/courses/new')
    await userEvent.click(await screen.findByRole('button', { name: 'Create course' }))
    expect(await screen.findByText(/some fields need attention/i)).toBeInTheDocument()
    expect(screen.getByText('Choose a category')).toBeInTheDocument()
  })

  it('lets a co-admin give a member access to a course', async () => {
    await renderAs(...CO_ADMIN, '/admin/users/usr_member')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rahul Verma' }),
    ).toBeInTheDocument()
    expect(screen.getByText('No access yet')).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Give access' })[0] as HTMLElement)
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('combobox', { name: /content/i }))
    await userEvent.click(
      await screen.findByRole('option', { name: 'Python for Absolute Beginners' }),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: 'Give access' }))
    expect(await screen.findByText('Access given to Rahul Verma.')).toBeInTheDocument()
    expect(await screen.findByRole('list', { name: 'Access' })).toHaveTextContent(
      'Python for Absolute Beginners',
    )
  })
})
