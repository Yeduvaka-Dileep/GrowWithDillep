import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { AppDataTable, type AppDataColumn } from './AppDataTable'

type Row = { id: string; name: string; plan: string }

const rows: Row[] = [
  { id: 'a', name: 'Priya', plan: '90 days' },
  { id: 'b', name: 'Rahul', plan: '1 year' },
]
const columns: AppDataColumn<Row>[] = [
  { id: 'name', header: 'Name', primary: true, render: (r) => r.name },
  { id: 'plan', header: 'Plan', render: (r) => r.plan },
]

/** Makes every media query match, so `up('md')` is true (desktop). */
function desktop() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    onchange: null,
    dispatchEvent: () => false,
  }))
}

describe('AppDataTable', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows a card per row with "label: value" lines on phones', async () => {
    const onRowClick = vi.fn()
    renderWithProviders(
      <AppDataTable
        label="Users"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        onRowClick={onRowClick}
      />,
    )
    const list = screen.getByRole('list', { name: 'Users' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(within(list).getAllByText('Plan:')).toHaveLength(2)
    await userEvent.click(screen.getByText('Rahul'))
    expect(onRowClick).toHaveBeenCalledWith(rows[1])
  })

  it('shows a table with headers and an actions column on desktop', async () => {
    desktop()
    const onAction = vi.fn()
    renderWithProviders(
      <AppDataTable
        label="Users"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        actions={(r) => <button onClick={() => onAction(r.id)}>Edit {r.name}</button>}
      />,
    )
    const table = screen.getByRole('table', { name: 'Users' })
    expect(within(table).getByRole('columnheader', { name: 'Plan' })).toBeInTheDocument()
    expect(within(table).getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
    await userEvent.click(within(table).getByRole('button', { name: 'Edit Priya' }))
    expect(onAction).toHaveBeenCalledWith('a')
  })
})
